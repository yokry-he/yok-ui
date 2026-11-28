import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { components, type ComponentPackage } from '../docs/.vitepress/data/componentRegistry'

const workspaceRoot = resolve(__dirname, '..')

const packageEntries: Record<ComponentPackage, { importName: ComponentPackage; srcName: string }> = {
  '@yok-ui/core': {
    importName: '@yok-ui/core',
    srcName: 'core'
  },
  '@yok-ui/product': {
    importName: '@yok-ui/product',
    srcName: 'product'
  },
  '@yok-ui/admin': {
    importName: '@yok-ui/admin',
    srcName: 'admin'
  },
  '@yok-ui/brand': {
    importName: '@yok-ui/brand',
    srcName: 'brand'
  }
}

function componentDirsForPackage(srcName: string) {
  const componentsDir = resolve(workspaceRoot, 'packages', srcName, 'src/components')

  return readdirSync(componentsDir)
    .filter((dirName) => {
      const componentPath = resolve(componentsDir, dirName)
      const entryPath = resolve(componentPath, 'index.ts')

      if (dirName.startsWith('_')) {
        return false
      }

      return statSync(componentPath).isDirectory() && existsSync(entryPath) && statSync(entryPath).isFile()
    })
    .sort()
}

function packageIndexSource(srcName: string) {
  return readFileSync(resolve(workspaceRoot, 'packages', srcName, 'src/index.ts'), 'utf8')
}

describe('package export contract', () => {
  it('exports every component directory from its package root entry', () => {
    Object.values(packageEntries).forEach(({ srcName }) => {
      const source = packageIndexSource(srcName)

      componentDirsForPackage(srcName).forEach((dirName) => {
        expect(
          source.includes(`'./components/${dirName}'`) || source.includes(`"./components/${dirName}"`),
          `packages/${srcName}/src/index.ts should export ./components/${dirName}`
        ).toBe(true)
      })
    })
  })

  it('keeps docs registry component names importable from their package root', async () => {
    const packageModules = {
      '@yok-ui/core': await import('@yok-ui/core'),
      '@yok-ui/product': await import('@yok-ui/product'),
      '@yok-ui/admin': await import('@yok-ui/admin'),
      '@yok-ui/brand': await import('@yok-ui/brand')
    } satisfies Record<ComponentPackage, Record<string, unknown>>

    components.forEach((component) => {
      expect(
        packageModules[component.packageName],
        `${component.name} should be exported by ${component.packageName}`
      ).toHaveProperty(component.name)
    })
  }, 15000)

  it('ships independently importable JavaScript entries for every component directory', async () => {
    Object.values(packageEntries).forEach(({ srcName }) => {
      componentDirsForPackage(srcName).forEach((dirName) => {
        expect(
          existsSync(resolve(workspaceRoot, 'packages', srcName, 'dist/components', dirName, 'index.js')),
          `@yok-ui/${srcName}/${dirName} should have an independent JavaScript entry`
        ).toBe(true)
      })
    })

    const representativeEntries = [
      ['core', 'button', 'YButton'],
      ['product', 'command-palette', 'YCommandPalette'],
      ['admin', 'data-table', 'YDataTable'],
      ['brand', 'brand-hero', 'YBrandHero']
    ] as const

    for (const [packageName, componentDir, exportName] of representativeEntries) {
      const entryUrl = pathToFileURL(
        resolve(workspaceRoot, 'packages', packageName, 'dist/components', componentDir, 'index.js')
      ).href
      const componentModule = await import(entryUrl)

      expect(componentModule, `@yok-ui/${packageName}/${componentDir} should export ${exportName}`)
        .toHaveProperty(exportName)
    }
  }, 15000)

  it('ships an independently importable stylesheet for every component directory', () => {
    Object.values(packageEntries).forEach(({ srcName }) => {
      componentDirsForPackage(srcName).forEach((dirName) => {
        expect(
          existsSync(resolve(workspaceRoot, 'packages', srcName, 'dist/components', dirName, 'style.css')),
          `@yok-ui/${srcName}/${dirName}/style.css should exist after build`
        ).toBe(true)
      })
    })

    const coreStyle = readFileSync(resolve(workspaceRoot, 'packages/core/dist/index.css'), 'utf8')
    const buttonStyle = readFileSync(
      resolve(workspaceRoot, 'packages/core/dist/components/button/style.css'),
      'utf8'
    )
    const selectStyle = readFileSync(
      resolve(workspaceRoot, 'packages/core/dist/components/select/style.css'),
      'utf8'
    )

    expect(coreStyle).toContain('.yok-button')
    expect(coreStyle).toContain('.yok-select')
    expect(buttonStyle).toContain('.yok-button')
    expect(selectStyle).toContain('.yok-select')
    expect(buttonStyle.length).toBeLessThan(coreStyle.length)
    expect(selectStyle.length).toBeLessThan(coreStyle.length)
  })
})
