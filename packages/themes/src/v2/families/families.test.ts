import { describe, expect, it } from 'vitest'
import {
  compileThemeDraft,
  createDefaultThemeDraft,
  getThemeFamily,
  auditCompiledTheme,
  themeFamilies,
  themePresets
} from '../../index'

describe('主题 V2 官方家族', () => {
  it('提供原有四个家族和十二套新皮肤的三种模式', () => {
    expect(themeFamilies).toHaveLength(16)
    expect(new Set(themeFamilies.map((family) => family.id)).size).toBe(16)
    expect(themePresets).toHaveLength(48)
    expect(new Set(themePresets.map((preset) => preset.id)).size).toBe(48)
  })

  it.each(themeFamilies)('$label 包含中英文标签、说明和三个完整模式', (family) => {
    expect(family.label).toMatch(/[\u3400-\u9fff]/u)
    expect(family.labelEn).toMatch(/[A-Za-z]/)
    expect(family.description).toMatch(/[\u3400-\u9fff]/u)
    expect(Object.keys(family.modes).sort()).toEqual(['dark', 'high-contrast', 'light'])

    for (const definition of Object.values(family.modes)) {
      expect(Object.keys(definition.primitive)).toEqual(expect.arrayContaining([
        'color', 'typography', 'spacing', 'size', 'radius', 'shadow', 'border', 'motion', 'zIndex'
      ]))
      expect(Object.keys(definition.semantic)).toEqual(expect.arrayContaining([
        'page', 'surface', 'text', 'action', 'status', 'border', 'focus', 'code', 'control'
      ]))
    }
  })

  it('保持四个主题家族的视觉人格差异', () => {
    const byId = Object.fromEntries(themeFamilies.map((family) => [family.id, family]))
    const editorial = compileThemeDraft({ ...createDefaultThemeDraft(), family: 'editorial' }, byId.editorial)
    const candy = compileThemeDraft({ ...createDefaultThemeDraft(), family: 'candy-lab' }, byId['candy-lab'])
    const aurora = compileThemeDraft({ ...createDefaultThemeDraft(), family: 'aurora', mode: 'dark' }, byId.aurora)
    const verdant = compileThemeDraft(createDefaultThemeDraft(), byId.verdant)

    expect(Number.parseFloat(editorial.variables['--yok-primitive-radius-card']))
      .toBeLessThan(Number.parseFloat(candy.variables['--yok-primitive-radius-card']))
    expect(editorial.variables['--yok-primitive-shadow-raised'])
      .not.toBe(candy.variables['--yok-primitive-shadow-raised'])
    expect(aurora.variables['--yok-semantic-code-background'])
      .not.toBe(aurora.variables['--yok-semantic-page-background'])
    expect(verdant.variables['--yok-semantic-action-primary-default']).toMatch(/#(0f|14|16|18)[0-9a-f]{4}/i)
  })

  it('默认草稿保留四个家族各自的字体、排版节奏和控件密度', () => {
    const compiled = Object.fromEntries(themeFamilies.map((family) => [
      family.id,
      compileThemeDraft({ ...createDefaultThemeDraft(), family: family.id }, family)
    ]))

    expect(new Set(themeFamilies.map((family) => (
      compiled[family.id].variables['--yok-primitive-typography-font-family']
    ))).size).toBeGreaterThan(1)
    expect(new Set(themeFamilies.map((family) => (
      compiled[family.id].variables['--yok-primitive-typography-font-size-body']
    ))).size).toBeGreaterThan(1)
    expect(new Set(themeFamilies.map((family) => (
      compiled[family.id].variables['--yok-primitive-typography-line-height-reading']
    ))).size).toBeGreaterThan(1)
    expect(new Set(themeFamilies.map((family) => (
      compiled[family.id].variables['--yok-primitive-spacing-page-section']
    ))).size).toBeGreaterThan(1)
    expect(new Set(themeFamilies.map((family) => (
      compiled[family.id].variables['--yok-primitive-size-control-height']
    ))).size).toBeGreaterThan(1)
  })

  it('显式字体与密度设置可以覆盖家族默认人格', () => {
    const family = getThemeFamily('editorial')
    const inherited = compileThemeDraft({ ...createDefaultThemeDraft(), family: family.id }, family)
    const overridden = compileThemeDraft({
      ...createDefaultThemeDraft(),
      family: family.id,
      font: 'system',
      density: 'compact'
    }, family)

    expect(inherited.font).toBe(family.defaultFont)
    expect(inherited.density).toBe(family.defaultDensity)
    expect(inherited.variables['--yok-primitive-typography-font-family']).toContain('ui-serif')
    expect(overridden.variables['--yok-primitive-typography-font-family']).toContain('ui-sans-serif')
    expect(overridden.variables['--yok-primitive-size-control-height']).toBe('32px')
    expect(overridden.variables['--yok-primitive-spacing-control-inline']).toBe('8px')
    expect(overridden.variables['--yok-primitive-spacing-page-section']).toBe('24px')
  })

  it('内置家族、预设、模式和 Token 树均为深只读，外部写入不会污染后续编译', () => {
    const family = getThemeFamily('verdant')
    const before = compileThemeDraft(createDefaultThemeDraft(), family)

    expect(Object.isFrozen(themeFamilies)).toBe(true)
    expect(Object.isFrozen(themePresets)).toBe(true)
    expect(Object.isFrozen(themePresets[0])).toBe(true)
    expect(Object.isFrozen(family)).toBe(true)
    expect(Object.isFrozen(family.modes)).toBe(true)
    expect(Object.isFrozen(family.modes.light.primitive.color)).toBe(true)
    expect(Object.isFrozen(family.modes.light.semantic.surface)).toBe(true)

    expect(() => {
      const unsafe = family as unknown as {
        modes: { light: { primitive: { color: { accent: string } } } }
      }
      unsafe.modes.light.primitive.color.accent = '#ff0000'
    }).toThrow(TypeError)

    expect(compileThemeDraft(createDefaultThemeDraft(), getThemeFamily('verdant')).variables)
      .toEqual(before.variables)
  })

  it.each(themePresets)('$label 通过官方主题审计且没有表面层级告警', (preset) => {
    const family = getThemeFamily(preset.family)
    const compiled = compileThemeDraft({
      ...createDefaultThemeDraft(),
      family: preset.family,
      mode: preset.mode
    }, family)
    const issues = auditCompiledTheme(compiled, {
      evidence: { statusNonColorCues: ['icon', 'text', 'shape'] }
    })

    expect(issues.filter((issue) => issue.code === 'SURFACE_HIERARCHY')).toEqual([])
    expect(issues.filter((issue) => issue.severity === 'error')).toEqual([])
  })

  it.each(themePresets)('$label 预设可以完整编译且不存在缺失引用', (preset) => {
    const family = getThemeFamily(preset.family)
    const compiled = compileThemeDraft({
      ...createDefaultThemeDraft(),
      family: preset.family,
      mode: preset.mode
    }, family)

    expect(Object.keys(compiled.variables).length).toBeGreaterThan(50)
    expect(compiled.variables['--yok-semantic-page-background']).toBeTruthy()
    expect(compiled.variables['--yok-semantic-control-min-height']).toBeTruthy()
    expect(compiled.variables['--yok-primitive-typography-font-family']).toBeTruthy()
  })

  it.each(themeFamilies)('$label 的高对比模式提供至少 2px 焦点环', (family) => {
    const compiled = compileThemeDraft({
      ...createDefaultThemeDraft(),
      family: family.id,
      mode: 'high-contrast'
    }, family)

    expect(Number.parseFloat(compiled.variables['--yok-semantic-focus-ring-width'])).toBeGreaterThanOrEqual(2)
  })
})
