import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, normalize, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const workspaceRoot = resolve(__dirname, '..')

const packageNames = ['core', 'product', 'admin', 'brand', 'hooks', 'icons', 'themes', 'resolver', 'i18n'] as const

interface PackageManifest {
  name: string
  description?: string
  license?: string
  keywords?: string[]
  files?: string[]
  main?: string
  module?: string
  types?: string
  exports?: Record<string, unknown>
  sideEffects?: string[] | boolean
}

function readPackageManifest(packageName: (typeof packageNames)[number]) {
  const packageDir = resolve(workspaceRoot, 'packages', packageName)
  const source = readFileSync(resolve(packageDir, 'package.json'), 'utf8')

  return {
    packageDir,
    manifest: JSON.parse(source) as PackageManifest
  }
}

function readMarkdownFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entryName) => {
    const entryPath = resolve(dir, entryName)
    const entryStat = statSync(entryPath)

    if (entryStat.isDirectory()) {
      return readMarkdownFiles(entryPath)
    }

    return entryName.endsWith('.md') ? [readFileSync(entryPath, 'utf8')] : []
  })
}

function exportTarget(exportValue: unknown) {
  if (typeof exportValue === 'string') {
    return exportValue
  }

  if (exportValue && typeof exportValue === 'object' && 'import' in exportValue) {
    return String((exportValue as { import: string }).import)
  }

  return ''
}

function resolveExportTarget(manifest: PackageManifest, exportPath: string) {
  const requestPath = `./${exportPath}`
  const exactTarget = exportTarget(manifest.exports?.[requestPath])

  if (exactTarget) {
    return exactTarget
  }

  for (const [exportPattern, exportValue] of Object.entries(manifest.exports ?? {})) {
    const wildcardIndex = exportPattern.indexOf('*')

    if (wildcardIndex < 0 || exportPattern.indexOf('*', wildcardIndex + 1) >= 0) {
      continue
    }

    const prefix = exportPattern.slice(0, wildcardIndex)
    const suffix = exportPattern.slice(wildcardIndex + 1)

    if (!requestPath.startsWith(prefix) || !requestPath.endsWith(suffix)) {
      continue
    }

    const wildcardValue = requestPath.slice(prefix.length, requestPath.length - suffix.length)
    const target = exportTarget(exportValue)

    if (target.includes('*')) {
      return target.replace('*', wildcardValue)
    }
  }

  return ''
}

describe('package manifests', () => {
  it('keeps every publishable package documented and packable', () => {
    packageNames.forEach((packageName) => {
      const { packageDir, manifest } = readPackageManifest(packageName)

      expect(manifest.description, `${manifest.name} should describe its npm purpose`).toBeTruthy()
      expect(manifest.license, `${manifest.name} should declare a license`).toBe('MIT')
      expect(manifest.keywords?.length, `${manifest.name} should expose npm search keywords`).toBeGreaterThan(0)
      expect(manifest.files, `${manifest.name} should whitelist published files`).toContain('dist')
      expect(manifest.files, `${manifest.name} should publish README.md`).toContain('README.md')
      expect(existsSync(resolve(packageDir, 'README.md')), `${manifest.name} should include README.md`).toBe(true)
      expect(manifest.files, `${manifest.name} should publish LICENSE`).toContain('LICENSE')
      expect(existsSync(resolve(packageDir, 'LICENSE')), `${manifest.name} should include LICENSE`).toBe(true)
      expect(manifest.main).toBe('./dist/index.js')
      expect(manifest.module).toBe('./dist/index.js')
      expect(manifest.types).toBe('./dist/index.d.ts')
    })
  })

  it('points package exports at files that exist after build', () => {
    packageNames.forEach((packageName) => {
      const { packageDir, manifest } = readPackageManifest(packageName)

      Object.entries(manifest.exports ?? {}).forEach(([exportPath, exportValue]) => {
        const target = exportTarget(exportValue)

        expect(target, `${manifest.name} ${exportPath} should resolve to an importable file`).toBeTruthy()

        if (target.includes('*')) {
          return
        }

        expect(
          existsSync(resolve(packageDir, target)),
          `${manifest.name} export ${exportPath} should point to ${target}`
        ).toBe(true)
      })
    })
  })

  it('exposes stable CSS entries for component packages and theme files', () => {
    ;(['core', 'product', 'admin', 'brand'] as const).forEach((packageName) => {
      const { manifest } = readPackageManifest(packageName)

      expect(manifest.exports?.['./style.css'], `${manifest.name} should expose ./style.css`).toBe('./dist/index.css')
      expect(manifest.sideEffects, `${manifest.name} should preserve CSS in bundlers`).toContain('**/*.css')
    })

    const { manifest: coreManifest } = readPackageManifest('core')

    expect(coreManifest.exports?.['./styles/base.css']).toBe('./dist/styles/base.css')
    expect(coreManifest.files).not.toContain('src/styles/base.css')

    const { packageDir, manifest } = readPackageManifest('themes')
    const themeExports = [
      './yok-light.css',
      './yok-clean.css',
      './yok-candy.css',
      './yok-mint.css',
      './yok-ocean.css',
      './yok-sakura.css',
      './yok-lavender.css',
      './yok-sunrise.css',
      './yok-forest.css',
      './yok-ink.css',
      './yok-peach.css',
      './yok-slate.css'
    ]

    themeExports.forEach((exportPath) => {
      const target = exportTarget(manifest.exports?.[exportPath])

      expect(target, `${manifest.name} should export ${exportPath}`).toBeTruthy()
      expect(existsSync(resolve(packageDir, target)), `${exportPath} should point to an existing CSS file`).toBe(true)
      expect(normalize(dirname(target)).replace(/^\.\//, '')).toBe('src/themes')
    })
  })

  it('exposes independently importable component subpaths', () => {
    ;(['core', 'product', 'admin', 'brand'] as const).forEach((packageName) => {
      const { packageDir, manifest } = readPackageManifest(packageName)
      const componentExport = manifest.exports?.['./*'] as { types?: string; import?: string } | undefined

      expect(componentExport?.types).toBe('./dist/components/*/index.d.ts')
      expect(componentExport?.import).toBe('./dist/components/*/index.js')
      expect(manifest.exports?.['./*/style.css']).toBe('./dist/components/*/style.css')

      const componentDirectory = resolve(packageDir, 'src/components')
      readdirSync(componentDirectory).forEach((componentName) => {
        const sourceEntry = resolve(componentDirectory, componentName, 'index.ts')

        if (!existsSync(sourceEntry)) {
          return
        }

        expect(
          existsSync(resolve(packageDir, componentExport!.types!.replace('*', componentName))),
          `${manifest.name}/${componentName} should expose generated types`
        ).toBe(true)
        expect(
          existsSync(resolve(packageDir, componentExport!.import!.replace('*', componentName))),
          `${manifest.name}/${componentName} should expose generated JavaScript`
        ).toBe(true)
        expect(
          existsSync(resolve(packageDir, `dist/components/${componentName}/style.css`)),
          `${manifest.name}/${componentName}/style.css should expose generated CSS`
        ).toBe(true)
      })
    })
  })

  it('keeps documented package CSS imports backed by package exports', () => {
    const packageByName = Object.fromEntries(
      packageNames.map((packageName) => {
        const { manifest } = readPackageManifest(packageName)

        return [manifest.name, manifest]
      })
    ) as Record<string, PackageManifest>

    const markdownSources = [
      ...readMarkdownFiles(resolve(workspaceRoot, 'docs')),
      ...packageNames.map((packageName) => readFileSync(resolve(workspaceRoot, 'packages', packageName, 'README.md'), 'utf8'))
    ]
    const cssImports = new Set<string>()

    markdownSources.forEach((source) => {
      source.match(/@yok-ui\/[^'"\s]+\.css/g)?.forEach((importPath) => cssImports.add(importPath))
    })

    expect(cssImports.size).toBeGreaterThan(0)

    cssImports.forEach((importPath) => {
      if (importPath.includes('<')) {
        return
      }

      const [, packageSlug, exportPath] = importPath.match(/^@yok-ui\/([^/]+)\/(.+)$/) ?? []
      const packageName = `@yok-ui/${packageSlug}`
      const manifest = packageByName[packageName]

      expect(manifest, `${importPath} should reference a known Yok UI package`).toBeTruthy()
      const target = resolveExportTarget(manifest, exportPath)

      expect(target, `${importPath} should be exposed through ${packageName} exports`).toBeTruthy()

      const packageDir = resolve(workspaceRoot, 'packages', packageSlug)
      expect(existsSync(resolve(packageDir, target)), `${importPath} should resolve to ${target}`).toBe(true)
    })
  })

  it('documents every workspace package in the package docs section', () => {
    const packageIndexSource = readFileSync(resolve(workspaceRoot, 'docs', 'packages', 'index.md'), 'utf8')
    const docsConfigSource = readFileSync(resolve(workspaceRoot, 'docs', '.vitepress', 'config.ts'), 'utf8')
    const docsManifestSource = readFileSync(resolve(workspaceRoot, 'docs', 'package.json'), 'utf8')

    packageNames.forEach((packageName) => {
      const { manifest } = readPackageManifest(packageName)
      const docsRoute = `/packages/${packageName}`

      expect(
        existsSync(resolve(workspaceRoot, 'docs', 'packages', `${packageName}.md`)),
        `${manifest.name} should have a package docs page`
      ).toBe(true)
      expect(packageIndexSource, `docs/packages/index.md should link ${manifest.name}`).toContain(manifest.name)
      expect(packageIndexSource, `docs/packages/index.md should link ${docsRoute}`).toContain(docsRoute)
      expect(docsConfigSource, `package sidebar should include ${docsRoute}`).toContain(docsRoute)

      if (!['resolver'].includes(packageName)) {
        expect(docsManifestSource, `docs should depend on ${manifest.name}`).toContain(`"${manifest.name}": "workspace:*"`)
      }
    })
  })
})
