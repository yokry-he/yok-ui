import { ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { YokPreferencesStorage } from '@yok-ui/core'
import {
  DOCS_PREFERENCES_STORAGE_KEY,
  createDocsPreferences,
  syncDocsDarkMode
} from './docsPreferences'

class MemoryStorage implements YokPreferencesStorage {
  readonly values = new Map<string, string>()

  getItem(key: string) {
    return this.values.get(key) ?? null
  }

  setItem(key: string, value: string) {
    this.values.set(key, value)
  }

  removeItem(key: string) {
    this.values.delete(key)
  }
}

describe('docs preferences adapter', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      media: '(prefers-color-scheme: dark)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn()
    })))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses a stable docs storage key and Chinese-first defaults', () => {
    const storage = new MemoryStorage()
    const preferences = createDocsPreferences({ storage, syncDom: false })
    preferences.start()
    preferences.setTheme('yok-mint')

    expect(preferences.locale.value).toBe('zh-CN')
    expect(storage.getItem(DOCS_PREFERENCES_STORAGE_KEY)).toContain('yok-mint')
    preferences.stop()
  })

  it('restores the docs selection after mount and matches VitePress to its effective scheme', () => {
    const storage = new MemoryStorage()
    const oldKey = 'yok-ui:docs-preferences:v1'
    const legacy = JSON.stringify({ version: 1, theme: 'yok-candy', font: 'rounded', locale: 'zh-CN', colorMode: 'light' })
    storage.setItem(oldKey, legacy)
    const target = document.createElement('div')
    const prefs = createDocsPreferences({ storage, target })
    expect(prefs.family.value).toBe('verdant')
    prefs.start()
    expect(prefs.family.value).toBe('candy-lab')
    const dark = ref(false)
    const stop = syncDocsDarkMode(prefs, dark)
    prefs.setFamily('aurora')
    prefs.setMode('dark')
    expect(dark.value).toBe(true)
    expect(target.dataset.yokThemeFamily).toBe('aurora')
    expect(prefs.providerProps.value.themeMode).toBe('dark')
    prefs.setMode('high-contrast')
    expect(dark.value).toBe(false)
    expect(prefs.mode.value).toBe('high-contrast')
    expect(storage.getItem(oldKey)).toBe(legacy)
    stop()
    prefs.stop()
  })

  it('keeps VitePress dark state and Yok UI color mode synchronized', () => {
    const preferences = createDocsPreferences({ storage: false, syncDom: false })
    const isDark = ref(false)
    preferences.start()
    const stop = syncDocsDarkMode(preferences, isDark)

    preferences.setColorMode('dark')
    expect(isDark.value).toBe(true)

    isDark.value = false
    expect(preferences.colorMode.value).toBe('light')

    stop()
    preferences.stop()
  })
})

it('命名配方可持久化并恢复，重复名称和写入失败不会覆盖已有主题', () => {
  const storage = new MemoryStorage()
  const prefs = createDocsPreferences({ storage, syncDom: false })
  prefs.start()
  const item = { name: '薄荷水雾', seed: '#54C7AA', style: 'tide', mode: 'light' } as const
  expect(prefs.saveGradient(item)).toBeUndefined()
  expect(prefs.saveGradient({ ...item, seed: '#fff' })).toContain('同名')
  prefs.selectGradient(item.name)
  const next = createDocsPreferences({ storage, syncDom: false })
  next.start()
  expect(next.activeGradient.value).toBe(item.name)
  expect(next.providerProps.value.themeOverrides).toEqual(prefs.providerProps.value.themeOverrides)
  next.setFamily('lagoon')
  expect(next.providerProps.value.themeOverrides).toBeUndefined()
  next.reset()
  expect(next.savedGradients.value).toEqual([item])
  vi.spyOn(storage, 'setItem').mockImplementation(() => { throw new Error('quota') })
  expect(next.saveGradient({ ...item, name: '另一款' })).toContain('重试')
  expect(next.savedGradients.value).toEqual([item])
  prefs.stop()
  next.stop()
})

it.each(['light', 'dark'] as const)('%s 模式编辑与删除操作保持当前配方、家族及持久化一致', mode => {
  const storage = new MemoryStorage()
  const prefs = createDocsPreferences({ storage, syncDom: false })
  prefs.start()
  const item = { name: '原主题', seed: '#587', style: 'tide', mode } as const
  prefs.saveGradient(item)
  prefs.saveGradient({ ...item, name: '备用' })
  prefs.selectGradient(item.name)
  const edited = { ...item, name: '新名称', seed: '#ad6272', style: 'dusk' } as const
  expect(prefs.updateGradient(item.name, { ...edited, name: ' 备用 ' })).toContain('同名')
  expect(prefs.updateGradient(item.name, edited)).toBeUndefined()
  expect(prefs.activeGradient.value).toBe('新名称')
  expect(prefs.family.value).toBe('guava')
  const restored = createDocsPreferences({ storage, syncDom: false })
  restored.start()
  expect(restored.activeGradient.value).toBe('新名称')
  expect(restored.savedGradients.value[0]).toEqual(edited)
  expect(restored.providerProps.value.themeOverrides).toEqual(prefs.providerProps.value.themeOverrides)
  const fail = vi.spyOn(storage, 'setItem').mockImplementation(() => { throw Error('quota') })
  expect(restored.updateGradient('新名称', item)).toContain('重试')
  expect(restored.deleteGradient('新名称')).toContain('重试')
  expect(restored.activeGradient.value).toBe('新名称')
  fail.mockRestore()
  expect(restored.updateGradient('备用', { ...item, name: '收藏' })).toBeUndefined()
  expect(restored.deleteGradient('收藏')).toBeUndefined()
  expect(restored.activeGradient.value).toBe('新名称')
  expect(restored.deleteGradient('新名称')).toBeUndefined()
  const afterDelete = createDocsPreferences({ storage, syncDom: false })
  afterDelete.start()
  expect(afterDelete.savedGradients.value).toEqual([])
  expect(afterDelete.activeGradient.value).toBeUndefined()
  expect(afterDelete.providerProps.value).toMatchObject({ themeFamily: 'guava', themeMode: mode })
  expect(afterDelete.providerProps.value.themeOverrides).toBeUndefined()
  afterDelete.stop()
  restored.stop()
  prefs.stop()
})

it('保存并应用只写入一次，失败时保留原有配色', () => {
  const storage = new MemoryStorage()
  const prefs = createDocsPreferences({ storage, syncDom: false })
  prefs.start()
  const write = vi.spyOn(storage, 'setItem')
  const item = { name: '春日', seed: '#ee8978', style: 'dusk', mode: 'light' } as const
  expect(prefs.saveGradient(item, true)).toBeUndefined()
  expect(write).toHaveBeenCalledTimes(1)
  expect(prefs.activeGradient.value).toBe(item.name)
  const old = prefs.providerProps.value
  write.mockImplementationOnce(() => { throw new Error('quota') })
  expect(prefs.updateGradient(item.name, { ...item, seed: '#7798bc' }, true)).toContain('重试')
  expect(prefs.providerProps.value).toEqual(old)
  prefs.stop()
})
