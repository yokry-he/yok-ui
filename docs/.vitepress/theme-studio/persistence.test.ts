import { afterEach, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useThemeStudio } from './useThemeStudio'
import { createDefaultThemeDraft } from '@yok-ui/themes'
import { createShareLink, DRAFT_STORAGE_KEY, listenToDraftChanges, loadLocalDraft, readShareLink, saveLocalDraft } from './persistence'

const draft = { ...createDefaultThemeDraft(), family: 'aurora' } as const
afterEach(() => localStorage.clear())

it('备份损坏内容后恢复默认并可重新保存', () => {
  localStorage.setItem(DRAFT_STORAGE_KEY, '{')
  expect(loadLocalDraft(localStorage)).toMatchObject({ status: 'recovered', draft: createDefaultThemeDraft() })
  expect(localStorage.getItem(DRAFT_STORAGE_KEY + '.corrupt')).toBe('{')
  expect(saveLocalDraft(localStorage, draft).ok).toBe(true)
  expect(loadLocalDraft(localStorage)).toEqual({ status: 'loaded', draft })
})

it('只接收其他标签的有效更新，支持清理监听', () => {
  const received: unknown[] = []
  const stop = listenToDraftChanges(window, value => received.push(value))
  saveLocalDraft(localStorage, draft)
  const event = new StorageEvent('storage', { key: DRAFT_STORAGE_KEY, newValue: localStorage.getItem(DRAFT_STORAGE_KEY) })
  window.dispatchEvent(event)
  stop()
  window.dispatchEvent(event)
  expect(received).toEqual([draft])
})

it('稳定压缩并恢复中文，超长及损坏链接保留原始草稿', async () => {
  const base = 'https://example.test/resources/theme-lab.html?lang=zh'
  const first = { ...draft, warnings: ['中文说明'], overrides: { docs: { alpha: 1, beta: 2 } } }
  const result = await createShareLink(first, base)
  expect(result.kind).toBe('url')
  if (result.kind !== 'url') throw Error('未生成分享链接')
  const second = { ...first, overrides: { docs: { beta: 2, alpha: 1 } } }
  expect(await createShareLink(second, base)).toEqual(result)
  expect(await readShareLink(result.url)).toEqual({ ok: true, draft: first })
  expect((await createShareLink(first, base, 20)).kind).toBe('file-required')
  expect((await readShareLink(base + '#theme=invalid')).ok).toBe(false)
})

it('按序列化后的 UTF-8 实际字节数限制对象，防止保存后无法读取', () => {
  const entry = { ...draft, extensions: { legacy: { entries: Array(600).fill('字'.repeat(90)) } } }
  expect(saveLocalDraft(localStorage, entry).ok).toBe(false)
  expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull()
})

it('存储写入失败时保留原始记录，回退到页面内草稿', () => {
  const blocked = { getItem: (key: string) => key === DRAFT_STORAGE_KEY ? 'damaged' : null, setItem: () => { throw Error('quota') } }
  expect(loadLocalDraft(blocked).status).toBe('unavailable')
  expect(saveLocalDraft(blocked, draft).ok).toBe(false)
})

it('多次损坏的原始内容各自保存在递增备份键', () => {
  for (const raw of ['first', 'second', 'third']) {
    localStorage.setItem(DRAFT_STORAGE_KEY, raw)
    expect(loadLocalDraft(localStorage).status).toBe('recovered')
  }
  const prefix = DRAFT_STORAGE_KEY + '.corrupt'
  expect([prefix, prefix + '.1', prefix + '.2'].map(key => localStorage.getItem(key))).toEqual(['first', 'second', 'third'])
})

it('已有备份且新备份超出配额时保留原始草稿，即使主键本可写入', () => {
  const existing = DRAFT_STORAGE_KEY + '.corrupt'
  localStorage.setItem(existing, 'first')
  localStorage.setItem(DRAFT_STORAGE_KEY, 'second')
  const quota = {
    getItem: (key: string) => localStorage.getItem(key),
    setItem(key: string, value: string) {
      if (key !== DRAFT_STORAGE_KEY) throw Error('quota')
      localStorage.setItem(key, value)
    }
  }
  expect(loadLocalDraft(quota).status).toBe('unavailable')
  expect(localStorage.getItem(existing)).toBe('first')
  expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBe('second')
})

it('离开时可同步校验并保存尚未发布预览的编辑，非法输入保留上次有效记录', () => {
  vi.useFakeTimers()
  const scope = effectScope()
  try {
    const studio = scope.run(() => useThemeStudio())!
    studio.setSelection({ mode: 'dark' })
    expect(studio.previewDraft.value.mode).toBe('light')
    expect(saveLocalDraft(localStorage, studio.draft.value).ok).toBe(true)
    studio.setOverride('semantic.text.primary', 'not-a-color')
    expect(saveLocalDraft(localStorage, studio.draft.value).ok).toBe(false)
    expect(loadLocalDraft(localStorage).draft).toMatchObject({ mode: 'dark', overrides: {} })
  } finally {
    scope.stop()
    vi.useRealTimers()
  }
})
