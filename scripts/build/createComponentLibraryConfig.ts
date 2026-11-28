import vue from '@vitejs/plugin-vue'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

interface ViteStyleMetadata {
  importedCss?: Set<string>
}

function createComponentStyleAssetsPlugin(packageRoot: string): Plugin {
  return {
    name: 'yok-ui:component-style-assets',
    apply: 'build',
    enforce: 'post',
    generateBundle(_outputOptions, bundle) {
      const cssAssets = new Map(
        Object.entries(bundle)
          .flatMap(([fileName, output]) => {
            if (output.type !== 'asset' || !output.fileName.endsWith('.css')) {
              return []
            }

            const source = typeof output.source === 'string'
              ? output.source
              : new TextDecoder().decode(output.source)

            return [[fileName, source] as const]
          })
      )

      const collectChunkCss = (
        fileName: string,
        visitedChunks = new Set<string>(),
        collectedCss = new Set<string>()
      ) => {
        if (visitedChunks.has(fileName)) {
          return collectedCss
        }

        visitedChunks.add(fileName)
        const output = bundle[fileName]

        if (!output || output.type !== 'chunk') {
          return collectedCss
        }

        output.imports.forEach((importedFile) => {
          collectChunkCss(importedFile, visitedChunks, collectedCss)
        })

        const metadata = (output as typeof output & { viteMetadata?: ViteStyleMetadata }).viteMetadata

        metadata?.importedCss?.forEach((cssFile) => collectedCss.add(cssFile))

        return collectedCss
      }

      const renderCss = (cssFiles: Iterable<string>) => Array.from(cssFiles)
        .map((fileName) => cssAssets.get(fileName) ?? '')
        .filter(Boolean)
        .join('\n')

      Object.values(bundle)
        .filter((output) => output.type === 'chunk' && output.isEntry)
        .sort((left, right) => left.fileName.localeCompare(right.fileName))
        .forEach((output) => {
          const componentMatch = output.fileName.match(/^components\/(.+)\/index\.js$/)

          if (!componentMatch) {
            return
          }

          this.emitFile({
            type: 'asset',
            fileName: `components/${componentMatch[1]}/style.css`,
            source: renderCss(collectChunkCss(output.fileName))
          })
        })

      const aggregateCssFiles = [
        ...(cssAssets.has('index.css') ? ['index.css'] : []),
        ...Array.from(cssAssets.keys())
          .filter((fileName) => fileName !== 'index.css')
          .sort((left, right) => left.localeCompare(right))
      ]
      const aggregateCss = renderCss(aggregateCssFiles)
      const indexStyle = bundle['index.css']

      if (indexStyle?.type === 'asset') {
        indexStyle.source = aggregateCss
      } else {
        this.emitFile({
          type: 'asset',
          fileName: 'index.css',
          source: aggregateCss
        })
      }

      const baseStylePath = resolve(packageRoot, 'src/styles/base.css')

      if (existsSync(baseStylePath)) {
        this.emitFile({
          type: 'asset',
          fileName: 'styles/base.css',
          source: readFileSync(baseStylePath, 'utf8')
        })
      }

      cssAssets.forEach((_source, fileName) => {
        if (fileName !== 'index.css') {
          delete bundle[fileName]
        }
      })
    }
  }
}

export function createComponentLibraryConfig(
  configUrl: string,
  external: readonly string[]
) {
  const packageRoot = fileURLToPath(new URL('.', configUrl))
  const componentsRoot = resolve(packageRoot, 'src/components')
  const componentEntries = Object.fromEntries(
    readdirSync(componentsRoot, { withFileTypes: true })
      .filter((entry) => (
        entry.isDirectory() &&
        !entry.name.startsWith('_') &&
        existsSync(resolve(componentsRoot, entry.name, 'index.ts'))
      ))
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((entry) => [entry.name, resolve(componentsRoot, entry.name, 'index.ts')])
  )

  return defineConfig({
    plugins: [vue(), createComponentStyleAssetsPlugin(packageRoot)],
    build: {
      cssCodeSplit: true,
      lib: {
        entry: {
          index: resolve(packageRoot, 'src/index.ts'),
          ...componentEntries
        },
        formats: ['es'],
        fileName: (_format, entryName) => (
          entryName === 'index' ? 'index.js' : `components/${entryName}/index.js`
        ),
        cssFileName: 'index'
      },
      rollupOptions: {
        external: [...external]
      }
    }
  })
}
