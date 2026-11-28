import { describe, expect, expectTypeOf, it } from 'vitest'
import { createDefaultThemeDraft } from '../index'
import type {
  DeepPartial,
  YokCompiledTheme,
  YokThemeDefinition,
  YokThemeDensity,
  YokThemeDensitySelection,
  YokThemeDraft,
  YokThemeFamily,
  YokThemeFontPreset,
  YokThemeFontSelection,
  YokThemeFamilyId,
  YokThemeMode,
  YokThemeMotion
} from '../index'

describe('主题 V2 默认草稿', () => {
  it('使用青岚日间、家族默认人格和克制动效', () => {
    expect(createDefaultThemeDraft()).toEqual({
      schemaVersion: 2,
      family: 'verdant',
      mode: 'light',
      density: 'family',
      font: 'family',
      motion: 'subtle',
      overrides: {}
    })
  })

  it('每次创建相互隔离的草稿和覆盖对象', () => {
    const first = createDefaultThemeDraft()
    const second = createDefaultThemeDraft()

    expect(first).not.toBe(second)
    expect(first.overrides).not.toBe(second.overrides)

    first.overrides.semantic = { text: { primary: '#123456' } }
    expect(second.overrides).toEqual({})
  })

  it('导出稳定的公共类型', () => {
    expectTypeOf<YokThemeFamilyId>().toEqualTypeOf<import('./families/lightSkins').LightSkinId | 'verdant' | 'editorial' | 'aurora' | 'candy-lab'>()
    expectTypeOf<YokThemeMode>().toEqualTypeOf<'light' | 'dark' | 'high-contrast'>()
    expectTypeOf<YokThemeDensity>().toEqualTypeOf<'compact' | 'standard' | 'comfortable'>()
    expectTypeOf<YokThemeDensitySelection>()
      .toEqualTypeOf<'family' | 'compact' | 'standard' | 'comfortable'>()
    expectTypeOf<YokThemeFontPreset>()
      .toEqualTypeOf<'system' | 'humanist' | 'rounded' | 'serif' | 'mono'>()
    expectTypeOf<YokThemeFontSelection>()
      .toEqualTypeOf<'family' | 'system' | 'humanist' | 'rounded' | 'serif' | 'mono'>()
    expectTypeOf<YokThemeMotion>().toEqualTypeOf<'none' | 'subtle' | 'expressive'>()
    expectTypeOf<YokThemeDraft>().toMatchTypeOf<{
      schemaVersion: 2
      overrides: DeepPartial<YokThemeDefinition>
    }>()
    expectTypeOf<YokThemeFamily>().toHaveProperty('modes')
    expectTypeOf<YokCompiledTheme>().toHaveProperty('variables')
  })
})
