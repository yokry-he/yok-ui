import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { compileThemeDraft, createDefaultThemeDraft, getThemeFamily, migrateThemeV1, yokSakura } from '@yok-ui/themes'
import { createDocsFirstPaintScript } from './docsFirstPaint'

const v1 = 'yok-ui:docs-preferences:v1'
const v2 = 'yok-ui:docs-preferences:v2'
const primary = '--yok-semantic-action-primary-default'
const page = '--yok-semantic-page-background'

function paint(dark = false, store: Pick<Storage, 'getItem'> = localStorage) {
  const source = createDocsFirstPaintScript()
  new Function('document', 'window', source)(document, { localStorage: store, matchMedia: () => ({ matches: dark }) })
  const sheet = document.querySelector<HTMLStyleElement>('#yok-docs-first-paint')?.sheet
  expect(sheet?.cssRules).toHaveLength(1)
  const rule = sheet!.cssRules[0] as CSSStyleRule
  expect(rule.selectorText).toContain('.docs-theme-scope')
  expect(rule.selectorText).toContain(':root')
  expect(rule.style.getPropertyPriority(primary)).toBe('important')
  return rule.style
}

beforeEach(() => { localStorage.clear(); document.documentElement.classList.remove('dark') })
afterEach(() => { document.getElementById('yok-docs-first-paint')?.remove() })

it('在客户端入口加载前覆盖 SSR 的内联调色板，并正确解析高对比模式', () => {
  localStorage.setItem(v2, JSON.stringify({ version: 2, family: 'aurora', mode: 'high-contrast' }))
  const style = paint(true)
  const expected = compileThemeDraft({ ...createDefaultThemeDraft(), family: 'aurora', mode: 'high-contrast' }, getThemeFamily('aurora'))
  expect(style.getPropertyValue(primary)).toBe(expected.variables[primary])
  expect(style.getPropertyValue(page)).toBe('#ffffff')
  expect(document.documentElement.classList.contains('dark')).toBe(false)
  expect(style.getPropertyValue('color-scheme')).toBe('light')
})

it('与 V1 命名皮肤和系统夜间迁移使用相同调色板，保留存储原文', () => {
  const raw = JSON.stringify({ version: 1, theme: 'yok-sakura', colorMode: 'system' })
  localStorage.setItem(v1, raw)
  localStorage.setItem(v2, '{broken')
  const daylight = paint().getPropertyValue(primary)
  expect(daylight).toBe(compileThemeDraft(migrateThemeV1(yokSakura, 'yok-sakura'), getThemeFamily('candy-lab')).variables[primary])
  document.getElementById('yok-docs-first-paint')!.remove()
  expect(paint(true).getPropertyValue(page)).toBe('#1a1117')
  expect(document.documentElement.classList.contains('dark')).toBe(true)
  expect(localStorage.getItem(v1)).toBe(raw)
  expect(localStorage.getItem(v2)).toBe('{broken')
})

it('已保存的兼容皮肤仍有效，伪造的家族、变量和字体不会进入样式', () => {
  localStorage.setItem(v2, JSON.stringify({ version: 2, family: 'candy-lab', mode: 'light', legacyTheme: 'yok-sakura' }))
  expect(paint().getPropertyValue(primary)).toBe(yokSakura.color.primary)
  document.getElementById('yok-docs-first-paint')!.remove()
  localStorage.setItem(v2, JSON.stringify({ version: 2, family: 'constructor', mode: 'dark',
    customFont: 'UNTRUSTED', legacyTheme: 'UNKNOWN', overrides: { [primary]: 'UNTRUSTED' } }))
  const style = paint()
  expect(style.getPropertyValue(page)).toBe('#101916')
  expect(style.cssText).not.toContain('UNTRUSTED')
})

it('存储访问被拒绝时仍按系统底色启动', () => {
  const style = paint(true, { getItem: vi.fn(() => { throw Error('denied') }) })
  expect(style.getPropertyValue(page)).toBe('#101916')
  expect(style.getPropertyValue('color-scheme')).toBe('dark')
})
