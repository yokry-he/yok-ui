import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createYokPreferences,
  useYokPreferences,
  type YokPreferencesStorage
} from './preferences'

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

function installMatchMedia(initialMatches = false) {
  let matches = initialMatches
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mediaQuery = {
    get matches() {
      return matches
    },
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener)
    }),
    removeEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener)
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn()
  } as unknown as MediaQueryList

  vi.stubGlobal('matchMedia', vi.fn(() => mediaQuery))

  return {
    mediaQuery,
    setMatches(nextMatches: boolean) {
      matches = nextMatches
      listeners.forEach((listener) => listener({ matches } as MediaQueryListEvent))
    }
  }
}

describe('Yok UI global preferences runtime', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-yok-theme')
    document.documentElement.removeAttribute('data-yok-font')
    document.documentElement.removeAttribute('data-yok-color-mode')
    document.documentElement.removeAttribute('lang')
    document.documentElement.removeAttribute('dir')
    document.documentElement.style.removeProperty('--yok-font-family')
    document.documentElement.style.colorScheme = ''
    installMatchMedia(false)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses Chinese-first defaults and exposes provider-ready props', () => {
    const preferences = createYokPreferences({ storage: false, syncDom: false })

    expect(preferences.locale.value).toBe('zh-CN')
    expect(preferences.theme.value).toBe('yok-light')
    expect(preferences.colorMode.value).toBe('system')
    expect(preferences.font.value).toBe('system')
    expect(preferences.resolvedTheme.value).toBe('yok-light')
    expect(preferences.providerProps.value).toMatchObject({
      locale: 'zh-CN', themeFamily: 'verdant', themeMode: 'light', themeMotion: 'subtle'
    })
    expect(preferences.density.value).toBe('family')
    expect(preferences.themeFont.value).toBe('family')
  })

  it('系统深色使用所选家族的夜间模式，恢复明亮时还原旧皮肤', () => {
    const media = installMatchMedia(false)
    const preferences = createYokPreferences({ storage: false, syncDom: false })
    preferences.start()
    preferences.setTheme('yok-sakura')

    expect(preferences.resolvedTheme.value).toBe('yok-sakura')

    media.setMatches(true)
    expect(preferences.resolvedColorMode.value).toBe('dark')
    expect(preferences.resolvedMode.value).toBe('dark')
    expect(preferences.family.value).toBe('candy-lab')
    expect(preferences.resolvedTheme.value).toBe('yok-sakura')

    media.setMatches(false)
    expect(preferences.resolvedTheme.value).toBe('yok-sakura')
    preferences.stop()
  })

  it('restores valid persisted values and ignores corrupted or invalid payloads', () => {
    const storage = new MemoryStorage()
    storage.setItem('valid', JSON.stringify({
      version: 1,
      locale: 'ja-JP',
      theme: 'yok-ocean',
      colorMode: 'dark',
      font: 'rounded'
    }))

    const restored = createYokPreferences({ storage, storageKey: 'valid', syncDom: false })
    expect(restored.providerProps.value).toMatchObject({
      locale: 'ja-JP', themeFamily: 'aurora', themeMode: 'dark', themeFont: 'rounded'
    })

    storage.setItem('broken', '{not-json')
    const broken = createYokPreferences({ storage, storageKey: 'broken', syncDom: false })
    expect(broken.locale.value).toBe('zh-CN')

    storage.setItem('invalid', JSON.stringify({
      version: 1,
      locale: '',
      theme: 'unknown',
      colorMode: 'sepia',
      font: ''
    }))
    const invalid = createYokPreferences({ storage, storageKey: 'invalid', syncDom: false })
    expect(invalid.locale.value).toBe('zh-CN')
    expect(invalid.theme.value).toBe('yok-light')
    expect(invalid.colorMode.value).toBe('system')
    expect(invalid.font.value).toBe('system')
  })

  it('synchronizes document attributes and restores host values on stop', () => {
    document.documentElement.setAttribute('lang', 'fr')
    document.documentElement.setAttribute('data-yok-theme', 'host-theme')
    document.documentElement.style.colorScheme = 'normal'

    const preferences = createYokPreferences({ storage: false })
    preferences.start()
    preferences.setLocale('ja-JP')
    preferences.setTheme('yok-mint')
    preferences.setColorMode('light')
    preferences.setFont('rounded')

    expect(document.documentElement.getAttribute('lang')).toBe('ja-JP')
    expect(document.documentElement.getAttribute('dir')).toBe('ltr')
    expect(document.documentElement.getAttribute('data-yok-theme')).toBe('yok-mint')
    expect(document.documentElement.getAttribute('data-yok-font')).toBe('rounded')
    expect(document.documentElement.getAttribute('data-yok-color-mode')).toBe('light')
    expect(document.documentElement.style.colorScheme).toBe('light')
    expect(document.documentElement.style.getPropertyValue('--yok-font-family')).toContain('ui-rounded')

    preferences.stop()
    expect(document.documentElement.getAttribute('lang')).toBe('fr')
    expect(document.documentElement.getAttribute('data-yok-theme')).toBe('host-theme')
    expect(document.documentElement.hasAttribute('data-yok-font')).toBe(false)
    expect(document.documentElement.style.colorScheme).toBe('normal')
  })

  it('accepts storage events from another tab and resets without leaving stale storage', () => {
    const storage = new MemoryStorage()
    const preferences = createYokPreferences({ storage, storageKey: 'shared', syncDom: false })
    preferences.start()

    window.dispatchEvent(new StorageEvent('storage', {
      key: 'shared',
      newValue: JSON.stringify({
        version: 1,
        locale: 'en-US',
        theme: 'yok-clean',
        colorMode: 'light',
        font: 'humanist'
      })
    }))

    expect(preferences.locale.value).toBe('en-US')
    expect(preferences.resolvedTheme.value).toBe('yok-clean')
    expect(preferences.font.value).toBe('humanist')

    preferences.reset()
    expect(storage.getItem('shared')).toBeNull()
    expect(preferences.locale.value).toBe('zh-CN')
    preferences.stop()
  })

  it('installs as a Vue plugin and exposes the same instance through injection', async () => {
    const preferences = createYokPreferences({ storage: false, syncDom: false })
    const Consumer = defineComponent({
      setup() {
        const injected = useYokPreferences()
        return () => h('output', injected.locale.value)
      }
    })

    const wrapper = mount(Consumer, {
      global: {
        plugins: [preferences]
      }
    })

    expect(wrapper.text()).toBe('zh-CN')
    preferences.setLocale('ja-JP')
    await nextTick()
    expect(wrapper.text()).toBe('ja-JP')
    wrapper.unmount()
    preferences.stop()
  })
  it('迁移 V1 到独立 V2 键并保留旧字节，后续优先读 V2', () => {
    const storage = new MemoryStorage()
    const v1 = 'yok-ui:preferences:v1'
    const v2 = 'yok-ui:preferences:v2'
    const old = JSON.stringify({ version: 1, theme: 'yok-mint', colorMode: 'system', font: '"我的字体", sans-serif' })
    storage.setItem(v1, old)
    const prefs = createYokPreferences({ storage, syncDom: false })
    prefs.start()
    expect(prefs.family.value).toBe('verdant')
    expect(prefs.legacyTheme.value).toBe('yok-mint')
    expect(prefs.providerProps.value.font).toBe('"我的字体", sans-serif')
    expect(JSON.parse(storage.getItem(v2)!)).toMatchObject({
      version: 2, family: 'verdant', mode: 'system', motion: 'subtle', density: 'family'
    })
    expect(storage.getItem(v1)).toBe(old)
    prefs.setFamily('candy-lab')
    prefs.setMode('high-contrast')
    prefs.setDensity('standard')
    prefs.setThemeFont('mono')
    prefs.setMotion('none')
    const restored = createYokPreferences({ storage, syncDom: false })
    expect(restored.legacyTheme.value).toBeUndefined()
    expect(restored.resolvedColorMode.value).toBe('light')
    expect(restored.providerProps.value).toMatchObject({
      themeFamily: 'candy-lab', themeMode: 'high-contrast', themeDensity: 'standard', themeFont: 'mono', themeMotion: 'none'
    })
    prefs.reset()
    expect(createYokPreferences({ storage, syncDom: false }).legacyTheme.value).toBeUndefined()
    prefs.stop()
  })

  it('恢复显式旧皮肤实际颜色，同时允许调节字体、密度与动效', () => {
    const target = document.createElement('div')
    target.style.setProperty('--yok-semantic-action-primary-default', 'rebeccapurple', 'important')
    const prefs = createYokPreferences({ storage: false, target })
    prefs.start()
    prefs.setTheme('yok-ink')
    expect(prefs.resolvedMode.value).toBe('dark')
    prefs.setTheme('yok-sakura')
    prefs.setDensity('compact')
    prefs.setMotion('none')
    expect(target.style.getPropertyValue('--yok-semantic-action-primary-default')).toBe('#a73561')
    expect(target.dataset.yokDensity).toBe('compact')
    prefs.setFont('"自定义", sans-serif')
    expect(target.style.getPropertyValue('--yok-primitive-typography-font-family')).toBe('"自定义", sans-serif')
    prefs.setFamily('candy-lab')
    expect(target.style.getPropertyValue('--yok-semantic-action-primary-default')).toBe('#a23869')
    prefs.stop()
    expect(target.style.getPropertyValue('--yok-semantic-action-primary-default')).toBe('rebeccapurple')
    expect(target.style.getPropertyPriority('--yok-semantic-action-primary-default')).toBe('important')
    expect(target.hasAttribute('data-yok-theme-family')).toBe(false)
  })

  it('损坏的 V2 原文在回退和下次修改后均可恢复', () => {
    const storage = new MemoryStorage()
    storage.setItem('broken', '{损坏')
    const prefs = createYokPreferences({ storage, storageKey: 'broken', syncDom: false })
    prefs.start()
    expect(prefs.family.value).toBe('verdant')
    expect(storage.getItem('broken')).toBe('{损坏')
    prefs.setFamily('editorial')
    expect([...storage.values.values()]).toContain('{损坏')
    expect(JSON.parse(storage.getItem('broken')!).family).toBe('editorial')
    prefs.stop()
  })

  it('跨标签删除与清空恢复默认且不会回写，stop 移除监听器', () => {
    const storage = new MemoryStorage()
    const prefs = createYokPreferences({ storage, storageKey: 'v2', syncDom: false })
    prefs.start()
    prefs.setFamily('editorial')
    const write = vi.spyOn(storage, 'setItem')
    for (const key of ['v2', null]) {
      window.dispatchEvent(new StorageEvent('storage', { key, newValue: null }))
      expect(prefs.family.value).toBe('verdant')
      expect(write).not.toHaveBeenCalled()
      prefs.setFamily('aurora')
      write.mockClear()
    }
    prefs.stop()
    window.dispatchEvent(new StorageEvent('storage', { key: 'v2', newValue: null }))
    expect(prefs.family.value).toBe('aurora')
    expect(write).not.toHaveBeenCalled()
  })

  it('服务端和延迟恢复的客户端先使用同一默认快照', () => {
    const storage = new MemoryStorage()
    storage.setItem('docs:v1', JSON.stringify({ version: 1, theme: 'yok-clean' }))
    const prefs = createYokPreferences({ storage, storageKey: 'docs:v2', legacyStorageKey: 'docs:v1', deferStorage: true })
    expect(prefs.family.value).toBe('verdant')
    expect(storage.getItem('docs:v2')).toBeNull()
    prefs.start()
    expect(prefs.family.value).toBe('editorial')
    prefs.stop()
    vi.stubGlobal('window', undefined)
    vi.stubGlobal('document', undefined)
    const ssr = createYokPreferences()
    ssr.start()
    expect(ssr.resolvedMode.value).toBe('light')
    ssr.stop()
  })

  it('V2 存储的 font 选择使用与主题草稿一致的 family 语义', () => {
    const storage = new MemoryStorage()
    storage.setItem('v2', JSON.stringify({ version: 2, family: 'editorial', font: 'mono' }))
    const prefs = createYokPreferences({ storage, storageKey: 'v2', syncDom: false })
    expect(prefs.themeFont.value).toBe('mono')
    prefs.start()
    prefs.setThemeFont('family')
    expect(JSON.parse(storage.getItem('v2')!).font).toBe('family')
    expect(prefs.font.value).toBe('serif')
    prefs.stop()
  })

  it('V2 轴值无效时保留原文，存储不可写时仍可在内存中切换', () => {
    const storage = new MemoryStorage()
    const original = JSON.stringify({ version: 2, family: 'invalid', mode: 'sepia' })
    storage.setItem('v2', original)
    const prefs = createYokPreferences({ storage, storageKey: 'v2', syncDom: false })
    prefs.start()
    prefs.setFamily('aurora')
    expect([...storage.values.values()]).toContain(original)
    const failedWrite = vi.spyOn(storage, 'setItem').mockImplementation(() => { throw new Error('quota') })
    prefs.setThemeFont('serif')
    expect(prefs.font.value).toBe('serif')
    expect(failedWrite).toHaveBeenCalled()
    prefs.stop()
  })

})
