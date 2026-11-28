import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { components } from '../../../docs/.vitepress/data/componentRegistry'
import {
  YokUiResolver,
  yokUiComponentPackages,
  yokUiPackageStyles,
  type YokUiPackageName
} from './index'

describe('YokUiResolver', () => {
  it('resolves core, product, admin and brand components with component style side effects', () => {
    const resolver = YokUiResolver()

    expect(resolver('YButton')).toEqual({
      name: 'YButton',
      from: '@yok-ui/core/button',
      sideEffects: [
        '@yok-ui/core/styles/base.css',
        '@yok-ui/core/button/style.css'
      ]
    })
    expect(resolver('YCommandPalette')).toEqual({
      name: 'YCommandPalette',
      from: '@yok-ui/product/command-palette',
      sideEffects: [
        '@yok-ui/core/styles/base.css',
        '@yok-ui/product/command-palette/style.css'
      ]
    })
    expect(resolver('YDataTable')).toEqual({
      name: 'YDataTable',
      from: '@yok-ui/admin/data-table',
      sideEffects: [
        '@yok-ui/core/styles/base.css',
        '@yok-ui/core/table/style.css',
        '@yok-ui/core/pagination/style.css',
        '@yok-ui/admin/data-table/style.css'
      ]
    })
    expect(resolver('YBrandHero')).toEqual({
      name: 'YBrandHero',
      from: '@yok-ui/brand/brand-hero',
      sideEffects: [
        '@yok-ui/core/styles/base.css',
        '@yok-ui/core/button/style.css',
        '@yok-ui/core/tag/style.css',
        '@yok-ui/brand/brand-hero/style.css'
      ]
    })
  })

  it('supports package-wide styles, disabled styles and package filtering', () => {
    const packageStyleResolver = YokUiResolver({ importStyle: 'package' })
    const noStyleResolver = YokUiResolver({ importStyle: false })
    const coreOnlyResolver = YokUiResolver({ packages: ['@yok-ui/core'] })

    expect(packageStyleResolver('YButton')).toEqual({
      name: 'YButton',
      from: '@yok-ui/core/button',
      sideEffects: '@yok-ui/core/style.css'
    })
    expect(noStyleResolver('YButton')).toEqual({
      name: 'YButton',
      from: '@yok-ui/core/button'
    })
    expect(coreOnlyResolver('YButton')).toBeTruthy()
    expect(coreOnlyResolver('YDataTable')).toBeUndefined()
  })

  it('supports explicit component exclusions', () => {
    const resolver = YokUiResolver({ exclude: ['YButton'] })

    expect(resolver('YButton')).toBeUndefined()
    expect(resolver('YInput')).toEqual({
      name: 'YInput',
      from: '@yok-ui/core/input',
      sideEffects: [
        '@yok-ui/core/styles/base.css',
        '@yok-ui/core/input/style.css'
      ]
    })
  })

  it('maps grouped component exports to their real component directory', () => {
    const resolver = YokUiResolver({ importStyle: false })

    expect(resolver('YButtonGroup')?.from).toBe('@yok-ui/core/button')
    expect(resolver('YIconButton')?.from).toBe('@yok-ui/core/button')
    expect(resolver('YAvatarGroup')?.from).toBe('@yok-ui/core/avatar')
    expect(resolver('YCheckboxGroup')?.from).toBe('@yok-ui/core/checkbox')
    expect(resolver('YDateRangePicker')?.from).toBe('@yok-ui/core/date-picker')
    expect(resolver('YSavedViewManager')?.from).toBe('@yok-ui/admin/saved-views')
  })

  it('includes and deduplicates styles for core components used by composite packages', () => {
    expect(YokUiResolver()('YSavedViewManager')?.sideEffects).toEqual([
      '@yok-ui/core/styles/base.css',
      '@yok-ui/core/tag/style.css',
      '@yok-ui/core/button/style.css',
      '@yok-ui/core/checkbox/style.css',
      '@yok-ui/core/input/style.css',
      '@yok-ui/core/textarea/style.css',
      '@yok-ui/admin/saved-views/style.css'
    ])
    expect(YokUiResolver()('YCopyButton')?.sideEffects).toEqual([
      '@yok-ui/core/styles/base.css',
      '@yok-ui/core/button/style.css',
      '@yok-ui/product/copy-button/style.css'
    ])
  })

  it('keeps every documented component available to auto import', () => {
    const resolver = YokUiResolver()

    components.forEach((component) => {
      expect(yokUiComponentPackages, `${component.name} should exist in resolver map`).toHaveProperty(component.name)
      const result = resolver(component.name)

      expect(result, `${component.name} should resolve from ${component.packageName}`).toEqual({
        name: component.name,
        from: expect.stringMatching(`^${component.packageName}/`),
        sideEffects: expect.arrayContaining([
          '@yok-ui/core/styles/base.css',
          `${result?.from}/style.css`
        ])
      })

      const [, packageSlug, componentSubpath] = result?.from.match(/^@yok-ui\/([^/]+)\/(.+)$/) ?? []

      expect(
        existsSync(resolve(__dirname, '../../..', 'packages', packageSlug, 'src/components', componentSubpath, 'index.ts')),
        `${result?.from} should resolve to a real component entry`
      ).toBe(true)
    })
  })

  it('does not resolve API type names as Vue components', () => {
    expect(YokUiResolver()('YTableColumn')).toBeUndefined()
    expect(YokUiResolver()('YFormRule')).toBeUndefined()
  })
})
