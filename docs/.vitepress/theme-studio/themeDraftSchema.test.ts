import { describe, expect, it } from 'vitest'
import { createGradientTheme, gradientStyles, createDefaultThemeDraft, resolveLegacyThemeName, themePresets, yokCandy, yokClean, yokForest, yokInk,
  yokLavender, yokLight, yokMint, yokOcean, yokPeach, yokSakura, yokSlate, yokSunrise } from '@yok-ui/themes'
import { parseThemeDraft } from './themeDraftSchema'

describe('不可信主题输入', () => {
  it('接受十二种官方预设和原始 V1 对象', () => {
    for (const { family, mode } of themePresets) {
      expect(parseThemeDraft({ ...createDefaultThemeDraft(), family, mode }).ok).toBe(true)
    }
    const result = parseThemeDraft(JSON.stringify(yokMint))
    expect(result.ok && result.draft.overrides.semantic?.action?.primary).toMatchObject({ default: yokMint.color.primary })
  })

  it('完整识别所有 V1 内置主题及其家族与模式', () => {
    const fixtures = { 'yok-candy': yokCandy, 'yok-clean': yokClean, 'yok-forest': yokForest, 'yok-ink': yokInk,
      'yok-lavender': yokLavender, 'yok-light': yokLight, 'yok-mint': yokMint, 'yok-ocean': yokOcean,
      'yok-peach': yokPeach, 'yok-sakura': yokSakura, 'yok-slate': yokSlate, 'yok-sunrise': yokSunrise }
    for (const [name, theme] of Object.entries(fixtures)) {
      expect(parseThemeDraft(JSON.stringify(theme)), name).toMatchObject({ ok: true, draft: resolveLegacyThemeName(name as keyof typeof fixtures) })
    }
  })
  it('按完整 V1 签名匹配墨夜与糖果；明确名称可用于自定义旧主题', () => {
    expect(parseThemeDraft(JSON.stringify(yokInk))).toMatchObject({ ok: true, draft: { family: 'aurora', mode: 'dark' } })
    expect(parseThemeDraft(yokCandy)).toMatchObject({ ok: true, draft: { family: 'candy-lab', mode: 'light' } })
    const custom = { ...yokInk, radius: { ...yokInk.radius, md: '24px' } }
    expect(parseThemeDraft({ name: 'yok-ink', tokens: custom })).toMatchObject({ ok: true, draft: { family: 'aurora', mode: 'dark' } })
    const fallback = parseThemeDraft(custom)
    expect(fallback).toMatchObject({ ok: true, draft: { family: 'verdant', mode: 'light' } })
    if (fallback.ok) expect(fallback.draft.warnings?.join('')).toContain('青岚（日间）')
  })
  it.each([
    ['family', { family: 'invalid' }], ['schemaVersion', { schemaVersion: 3 }],
    ['overrides.semantic.text.primary', { overrides: { semantic: { text: { primary: 'blue; margin:0' } } } }],
    ['overrides.primitive.typography.fontFamily', { overrides: { primitive: { typography: { fontFamily: '字'.repeat(300) } } } }],
    ['overrides.semantic.text.primary', { overrides: { semantic: { text: { primary: 'not-a-color' } } } }],
    ['overrides.primitive.radius.md', { overrides: { primitive: { radius: { md: '42swift' } } } }],
    ['overrides.semantic.text', { overrides: { semantic: { text: 0 } } }],
    ['overrides.docs.gridColor', { overrides: { docs: { gridColor: 'url(example)' } } }],
    ['overrides.semantic.test', { overrides: { semantic: { test: {} } } }],
    ['overrides.semantic.text.primary', { overrides: { semantic: { text: { primary: { ref: 'missing.reference' } } } } }],
    ['overrides', { overrides: JSON.parse('{"docs":{"__proto__":{"test":1}}}') }],
    ['overrides.docs.grid-color', { overrides: { docs: { 'grid-color': '#123456' } } }],
    ['overrides.docs.sample', { overrides: { docs: { sample: '"未闭合' } } }],
    ['overrides.semantic.text.primary', { overrides: { semantic: { text: { primary: 'rgb(1..2 0 0)' } } } }],
    ['overrides.primitive.motion.easing.standard', { overrides: { primitive: { motion: { easing: { standard: 'invalid' } } } } }],
    ['overrides.primitive.shadow.raised', { overrides: { primitive: { shadow: { raised: 'garbage' } } } }],
    ['unexpected', { unexpected: 'value' }]
  ])('报告中文错误与原始字段路径 %s', (path, patch) => {
    const result = parseThemeDraft({ ...createDefaultThemeDraft(), ...patch })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues.some(issue => issue.path.startsWith(path) && /[\u4e00-\u9fff]/.test(issue.message))).toBe(true)
  })
  it('在编译前给过长的 Token 引用链提供可定位错误', () => {
    const docs: Record<string, string | { ref: string }> = { value0: '12px' }
    for (let i = 1; i <= 80; i++) docs['value' + i] = { ref: 'docs.value' + (i - 1) }
    const result = parseThemeDraft({ ...createDefaultThemeDraft(), overrides: { docs } })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues[0].message).toContain('引用链')
  })
  it('拒绝缺少必需字段的 V1 和过深的扩展', () => {
    expect(parseThemeDraft({ color: {} }).ok).toBe(false)
    let value: unknown = 1
    for (let i = 0; i < 100; i++) value = { next: value }
    expect(parseThemeDraft({ ...createDefaultThemeDraft(), extensions: { legacy: { value } } }).ok).toBe(false)
  })
})

describe('自定义渐变主题导入', () => {
  it.each(gradientStyles)('$label 可从 JSON 还原', ({ id }) => {
    const theme = createGradientTheme('#54C7AA', id)
    const result = parseThemeDraft(JSON.stringify(theme))
    expect(result.ok ? result.draft.overrides : result.issues).toEqual(theme.overrides)
  })
})
