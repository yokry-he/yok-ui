import { computed, inject, ref, shallowRef, watchEffect,
  type App, type ComputedRef, type InjectionKey, type Ref } from 'vue'
import { createGradientTheme, gradientStyles, createDefaultThemeDraft, getThemeFamily, resolveLegacyThemeName,
  type YokThemeDensitySelection, type YokThemeFamilyId, type YokThemeFontSelection,
  type YokThemeMode, type YokThemeMotion, type YokThemeName } from '@yok-ui/themes'
import { createYokConfigContext, resolveYokScopeStyle, type YokConfigProviderProps } from './context'
import type { YokFontInput } from './fonts'
import { resolveYokLocale, type YokLocaleInput } from './locale'
import {
  validGradient, type SavedGradient, createPreferenceStorage, densities, families, fontSelection, isLegacyTheme, isThemeFont, member, modes,
  motions, normalizeFont, resolveBrowserStorage, type PreferenceState, type YokPreferenceMode, type YokPreferencesStorage
} from './preferenceStorage'

export type { YokPreferenceMode, YokPreferencesStorage } from './preferenceStorage'
export type YokColorMode = 'light' | 'dark' | 'system'

export interface YokPreferencesOptions {
  defaultLocale?: YokLocaleInput
  defaultFamily?: YokThemeFamilyId
  defaultMode?: YokPreferenceMode
  defaultDensity?: YokThemeDensitySelection
  defaultThemeFont?: YokThemeFontSelection
  defaultMotion?: YokThemeMotion
  defaultTheme?: YokThemeName
  defaultColorMode?: YokColorMode
  defaultFont?: YokFontInput
  storageKey?: string
  legacyStorageKey?: string
  /** 延迟到 start() 才读取持久化偏好，保证 SSR 首次水合的属性与文本一致。 */
  deferStorage?: boolean
  storage?: YokPreferencesStorage | false
  target?: HTMLElement | null
  syncDom?: boolean
  syncTabs?: boolean
}

export interface YokPreferences {
  savedGradients: ComputedRef<readonly SavedGradient[]>
  activeGradient: ComputedRef<string | undefined>
  saveGradient(item: SavedGradient, apply?: boolean): string | undefined
  updateGradient(originalName: string, item: SavedGradient, apply?: boolean): string | undefined
  deleteGradient(name: string): string | undefined
  selectGradient(name: string): void
  locale: Ref<string>
  family: Ref<YokThemeFamilyId>
  mode: Ref<YokPreferenceMode>
  resolvedMode: ComputedRef<YokThemeMode>
  density: Ref<YokThemeDensitySelection>
  themeFont: Ref<YokThemeFontSelection>
  motion: Ref<YokThemeMotion>
  legacyTheme: ComputedRef<YokThemeName | undefined>
  theme: Ref<YokThemeName>
  colorMode: Ref<YokColorMode>
  font: Ref<YokFontInput>
  resolvedTheme: ComputedRef<YokThemeName>
  resolvedColorMode: ComputedRef<'light' | 'dark'>
  providerProps: ComputedRef<YokConfigProviderProps>
  isStarted: Ref<boolean>
  setLocale(locale: YokLocaleInput): void
  setFamily(family: YokThemeFamilyId): void
  setMode(mode: YokPreferenceMode): void
  setDensity(density: YokThemeDensitySelection): void
  setThemeFont(font: YokThemeFontSelection): void
  setMotion(motion: YokThemeMotion): void
  setTheme(theme: YokThemeName): void
  setColorMode(mode: YokColorMode): void
  setFont(font: YokFontInput): void
  reset(): void
  start(): void
  stop(): void
  install(app: App): void
}

const compatibilityNames: Partial<Record<YokThemeFamilyId, YokThemeName>> = {
  verdant: 'yok-light', editorial: 'yok-clean', aurora: 'yok-ocean', 'candy-lab': 'yok-candy'
}
export const yokPreferencesInjectionKey: InjectionKey<YokPreferences> = Symbol('yok-preferences')

/** 仅恢复本实例接管的属性和变量，保留宿主的其它内联样式及 important 优先级。 */
function bindPreferenceDom(target: HTMLElement, props: ComputedRef<YokConfigProviderProps>,
  mode: Ref<YokPreferenceMode>, scheme: ComputedRef<'light' | 'dark'>) {
  const originalAttributes = new Map<string, string | null>()
  const originalStyles = new Map<string, { value: string; priority: string }>()
  const stop = watchEffect(() => {
    const config = createYokConfigContext(props.value)
    const attributes: Record<string, string> = {
      lang: config.locale.value, dir: config.direction.value, 'data-yok-theme': config.theme.value,
      'data-yok-theme-family': config.themeFamily.value, 'data-yok-theme-mode': config.themeMode.value,
      'data-yok-density': config.themeDensity.value, 'data-yok-font': config.font.value,
      'data-yok-motion': config.themeMotion.value, 'data-yok-color-mode': mode.value
    }
    for (const [name, value] of Object.entries(attributes)) {
      if (!originalAttributes.has(name)) originalAttributes.set(name, target.getAttribute(name))
      if (target.getAttribute(name) !== value) target.setAttribute(name, value)
    }
    const styles: Record<string, string> = { ...resolveYokScopeStyle(config), 'color-scheme': scheme.value }
    for (const [name, value] of Object.entries(styles)) {
      if (!originalStyles.has(name)) originalStyles.set(name, {
        value: target.style.getPropertyValue(name), priority: target.style.getPropertyPriority(name)
      })
      if (target.style.getPropertyValue(name) !== value) target.style.setProperty(name, value)
    }
  }, { flush: 'sync' })
  return () => {
    stop()
    for (const [name, value] of originalAttributes) {
      if (value === null) target.removeAttribute(name)
      else target.setAttribute(name, value)
    }
    for (const [name, { value, priority }] of originalStyles) {
      if (value) target.style.setProperty(name, value, priority)
      else target.style.removeProperty(name)
    }
  }
}

export function createYokPreferences(options: YokPreferencesOptions = {}): YokPreferences {
  const draft = createDefaultThemeDraft()
  const defaultSkin = !options.defaultFamily && isLegacyTheme(options.defaultTheme) ? options.defaultTheme : undefined
  const defaultFont = normalizeFont(options.defaultFont)
  const defaults: PreferenceState = {
    locale: resolveYokLocale(options.defaultLocale).name,
    family: options.defaultFamily ?? (defaultSkin ? resolveLegacyThemeName(defaultSkin).family : draft.family),
    mode: options.defaultMode ?? options.defaultColorMode ?? (defaultSkin === 'yok-ink' ? 'dark' : 'system'),
    density: options.defaultDensity ?? draft.density,
    motion: options.defaultMotion ?? draft.motion,
    themeFont: options.defaultThemeFont ?? draft.font,
    legacyTheme: defaultSkin,
    ...(!options.defaultThemeFont && defaultFont ? fontSelection(defaultFont) : {})
  }
  const storage = options.storage === false ? undefined : options.storage ?? resolveBrowserStorage()
  const requestedKey = options.storageKey ?? 'yok-ui:preferences:v2'
  const oldCustomKey = !options.legacyStorageKey && requestedKey.endsWith(':v1')
  const key = oldCustomKey ? requestedKey.slice(0, -1) + '2' : requestedKey
  const legacyKey = options.legacyStorageKey ?? (oldCustomKey ? requestedKey
    : key.endsWith(':v2') ? key.slice(0, -1) + '1' : undefined)
  const persistence = createPreferenceStorage(storage, key, legacyKey, defaults)
  let deferStorage = options.deferStorage === true
  const state = shallowRef<PreferenceState>(deferStorage ? defaults : persistence.load())
  const isStarted = ref(false)
  const systemDark = ref(false)

  function change(patch: Partial<PreferenceState>) {
    state.value = { ...state.value, ...patch }
    if (isStarted.value) persistence.write(state.value)
  }
  function setFamily(family: YokThemeFamilyId) {
    if (member(family, families)) change({ family, legacyTheme: undefined, activeGradient: undefined })
  }
  function setMode(mode: YokPreferenceMode) {
    if (member(mode, modes)) change({ mode, activeGradient: undefined })
  }
  function setDensity(density: YokThemeDensitySelection) {
    if (member(density, densities)) change({ density })
  }
  function setThemeFont(themeFont: YokThemeFontSelection) {
    if (isThemeFont(themeFont)) change({ themeFont, customFont: undefined })
  }
  function setMotion(motion: YokThemeMotion) {
    if (member(motion, motions)) change({ motion })
  }
  function setFont(font: YokFontInput) {
    const normalized = normalizeFont(font)
    if (normalized) change(fontSelection(normalized))
  }
  function setTheme(theme: YokThemeName) {
    if (!isLegacyTheme(theme)) return
    const selection = resolveLegacyThemeName(theme)
    change({ family: selection.family, legacyTheme: theme, activeGradient: undefined,
      mode: state.value.mode === 'system' && selection.mode === 'light' ? 'system' : selection.mode })
  }
  function setLocale(locale: YokLocaleInput) {
    change({ locale: resolveYokLocale(locale).name })
  }

  const locale = computed({ get: () => state.value.locale, set: setLocale })
  const family = computed({ get: () => state.value.family, set: setFamily })
  const mode = computed({ get: () => state.value.mode, set: setMode })
  const density = computed({ get: () => state.value.density, set: setDensity })
  const themeFont = computed({ get: () => state.value.themeFont, set: setThemeFont })
  const motion = computed({ get: () => state.value.motion, set: setMotion })
  const legacyTheme = computed(() => state.value.legacyTheme)
  const resolvedMode = computed(() => mode.value === 'system' ? systemDark.value ? 'dark' : 'light' : mode.value)
  // 当前四族的高对比预设均使用白底；CSS color-scheme 与旧版二值 API 跟随实际底色。
  const resolvedColorMode = computed(() => resolvedMode.value === 'dark' ? 'dark' : 'light')
  const colorMode = computed({ get: () => mode.value === 'high-contrast' ? 'light' : mode.value, set: setMode })
  const resolvedTheme = computed(() => legacyTheme.value ?? compatibilityNames[family.value] ?? 'yok-light')
  const theme = computed({ get: () => resolvedTheme.value, set: setTheme })
  const font = computed({ get: () => state.value.customFont
    ?? (themeFont.value === 'family' ? getThemeFamily(family.value).defaultFont : themeFont.value), set: setFont })
  const savedGradients = computed(() => state.value.savedGradients ?? [])
  const activeGradient = computed(() => state.value.activeGradient)
  const selectedDraft = computed(() => {
    const item = savedGradients.value.find(item => item.name === activeGradient.value)
    return item && createGradientTheme(item.seed, item.style, item.mode)
  })
  function persistGradients(next: PreferenceState) {
    if (!persistence.write(next)) return '浏览器未能保存主题，请检查本地存储后重试。'
    state.value = next
  }
  function writeGradient(input: SavedGradient, originalName?: string, apply = false) {
    const item = { ...input, name: input.name.trim() }
    if (!validGradient(item)) return '请输入 1 至 64 个字符的主题名称和有效配色。'
    const entries = savedGradients.value
    if (originalName !== undefined && !entries.some(entry => entry.name === originalName)) return '找不到要编辑的主题。'
    if (entries.some(entry => entry.name === item.name && entry.name !== originalName)) return '已有同名主题，请换一个名称。'
    const next = { ...state.value, savedGradients: originalName === undefined
      ? [...entries, item] : entries.map(entry => entry.name === originalName ? item : entry) }
    if (apply || (originalName !== undefined && originalName === activeGradient.value)) {
      next.legacyTheme = undefined
      next.activeGradient = item.name
      next.family = gradientStyles.find(style => style.id === item.style)!.family
      next.mode = item.mode
    }
    return persistGradients(next)
  }
  function saveGradient(item: SavedGradient, apply = false) { return writeGradient(item, undefined, apply) }
  function updateGradient(originalName: string, item: SavedGradient, apply = false) { return writeGradient(item, originalName, apply) }
  function deleteGradient(name: string) {
    const entries = savedGradients.value.filter(entry => entry.name !== name)
    if (entries.length === savedGradients.value.length) return '找不到要删除的主题。'
    // 删除当前配方后保留家族和明暗模式，直接使用该家族的内置色板。
    return persistGradients({ ...state.value, savedGradients: entries,
      activeGradient: name === activeGradient.value ? undefined : activeGradient.value })
  }
  function selectGradient(name: string) {
    const item = savedGradients.value.find(item => item.name === name)
    const recipe = gradientStyles.find(style => style.id === item?.style)
    if (item && recipe) change({ activeGradient: name, family: recipe.family, mode: item.mode, legacyTheme: undefined })
  }
  const providerProps = computed<YokConfigProviderProps>(() => {
    const skin = legacyTheme.value
    const useLegacyPalette = skin && resolveLegacyThemeName(skin).mode === resolvedMode.value
    return {
      locale: locale.value,
      theme: theme.value,
      ...(selectedDraft.value && { themeOverrides: selectedDraft.value.overrides }),
      ...(useLegacyPalette ? {} : { themeFamily: family.value, themeMode: resolvedMode.value }),
      themeDensity: density.value,
      themeMotion: motion.value,
      ...(state.value.customFont ? { font: state.value.customFont } : { themeFont: themeFont.value })
    }
  })

  let stopDom: (() => void) | undefined
  let mediaQuery: MediaQueryList | undefined
  function handleMediaChange(event: MediaQueryListEvent) { systemDark.value = event.matches }
  function handleStorage(event: StorageEvent) {
    if (event.storageArea && event.storageArea !== storage) return
    if (event.key === key || event.key === null) state.value = persistence.decode(event.newValue)
  }

  function start() {
    if (isStarted.value) return
    if (deferStorage) {
      state.value = persistence.load()
      deferStorage = false
    }
    if (typeof window !== 'undefined') {
      if (typeof window.matchMedia === 'function') {
        mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
        systemDark.value = mediaQuery.matches
        if (mediaQuery.addEventListener) mediaQuery.addEventListener('change', handleMediaChange)
        else mediaQuery.addListener?.(handleMediaChange)
      }
      if (storage && options.syncTabs !== false) window.addEventListener('storage', handleStorage)
    }
    const target = options.target === undefined
      ? typeof document === 'undefined' ? undefined : document.documentElement : options.target
    if (target && options.syncDom !== false) stopDom = bindPreferenceDom(target, providerProps, mode, resolvedColorMode)
    isStarted.value = true
  }

  function stop() {
    if (!isStarted.value) return
    if (mediaQuery?.removeEventListener) mediaQuery.removeEventListener('change', handleMediaChange)
    else mediaQuery?.removeListener?.(handleMediaChange)
    mediaQuery = undefined
    if (typeof window !== 'undefined') window.removeEventListener('storage', handleStorage)
    stopDom?.()
    stopDom = undefined
    isStarted.value = false
  }

  const preferences: YokPreferences = {
    savedGradients, activeGradient, saveGradient, updateGradient, deleteGradient, selectGradient, locale, family, mode, resolvedMode, density, themeFont, motion, legacyTheme, theme, colorMode, font,
    resolvedTheme, resolvedColorMode, providerProps, isStarted, setLocale, setTheme, setFamily, setMode,
    setDensity, setThemeFont, setMotion, setColorMode: setMode, setFont,
    reset() {
      if (savedGradients.value.length) {
        state.value = { ...defaults, savedGradients: savedGradients.value }
        persistence.write(state.value)
      } else {
        state.value = defaults
        persistence.reset()
      }
    },
    start,
    stop,
    install(app) {
      app.provide(yokPreferencesInjectionKey, preferences)
      start()
      app.onUnmount(stop)
    }
  }
  return preferences
}

export function useYokPreferences(): YokPreferences
export function useYokPreferences(optional: true): YokPreferences | undefined
export function useYokPreferences(optional = false) {
  const preferences = inject(yokPreferencesInjectionKey, undefined)
  if (!preferences && !optional) {
    throw new Error('未找到 Yok UI 全局偏好实例，请先通过 app.use(createYokPreferences()) 安装。')
  }
  return preferences
}
