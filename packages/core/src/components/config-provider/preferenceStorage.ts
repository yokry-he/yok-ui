import {
  builtinThemes, gradientStyles, type GradientStyle, resolveLegacyThemeName, themeFamilies,
  type YokThemeDensitySelection, type YokThemeFamilyId, type YokThemeFontSelection,
  type YokThemeMode, type YokThemeMotion, type YokThemeName
} from '@yok-ui/themes'
import { isYokFontPreset } from './fonts'
import { resolveYokLocale } from './locale'

export type YokPreferenceMode = YokThemeMode | 'system'

export interface YokPreferencesStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface SavedGradient {
  name: string
  seed: string
  style: GradientStyle
  mode: 'light' | 'dark'
}

export function validGradient(value: unknown): value is SavedGradient {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<SavedGradient>
  return typeof item.name === 'string' && item.name === item.name.trim() && item.name.length > 0 && item.name.length <= 64
    && typeof item.seed === 'string' && /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(item.seed)
    && gradientStyles.some(style => style.id === item.style) && (item.mode === 'light' || item.mode === 'dark')
}

export interface PreferenceState {
  savedGradients?: SavedGradient[]
  activeGradient?: string
  locale: string
  family: YokThemeFamilyId
  mode: YokPreferenceMode
  density: YokThemeDensitySelection
  themeFont: YokThemeFontSelection
  motion: YokThemeMotion
  customFont?: string
  legacyTheme?: YokThemeName
}

export const families: readonly YokThemeFamilyId[] = themeFamilies.map(item => item.id)
export const modes = ['light', 'dark', 'high-contrast', 'system'] as const
export const densities = ['family', 'standard', 'comfortable', 'compact'] as const
export const motions = ['none', 'subtle', 'expressive'] as const
const themes: readonly YokThemeName[] = builtinThemes.map(item => item.name)

export function member<T extends string>(value: unknown, choices: readonly T[]): value is T {
  return typeof value === 'string' && choices.includes(value as T)
}

export function isLegacyTheme(value: unknown): value is YokThemeName {
  return member(value, themes)
}

export function isThemeFont(value: unknown): value is YokThemeFontSelection {
  return typeof value === 'string' && (value === 'family' || isYokFontPreset(value))
}

export function normalizeFont(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed && trimmed.length <= 512 ? trimmed : undefined
}

export function fontSelection(font: string): Pick<PreferenceState, 'themeFont' | 'customFont'> {
  return isYokFontPreset(font) ? { themeFont: font, customFont: undefined } : { themeFont: 'family', customFont: font }
}

interface StoredPreferences {
  version: 1 | 2
  state: PreferenceState
  damaged?: boolean
}

function parse(raw: string, defaults: PreferenceState): StoredPreferences | undefined {
  try {
    const data = JSON.parse(raw)
    if (!data || (data.version !== 1 && data.version !== 2)) return
    const locale = typeof data.locale === 'string' && data.locale.trim() && data.locale.length <= 64
      ? resolveYokLocale(data.locale).name : defaults.locale
    if (data.version === 1) {
      const legacyTheme = isLegacyTheme(data.theme) ? data.theme : defaults.legacyTheme
      const selection = legacyTheme && resolveLegacyThemeName(legacyTheme)
      const font = normalizeFont(data.font)
      const mode = member(data.colorMode, ['light', 'dark', 'system'] as const)
        ? data.colorMode : selection?.mode === 'dark' ? 'dark' : defaults.mode
      return {
        version: 1,
        state: { ...defaults, locale, legacyTheme, family: selection?.family ?? defaults.family, mode,
          ...(font ? fontSelection(font) : {}) }
      }
    }
    const family = member(data.family, families) ? data.family : defaults.family
    const legacyTheme = isLegacyTheme(data.legacyTheme) && resolveLegacyThemeName(data.legacyTheme).family === family
      ? data.legacyTheme : undefined
    const savedFont = data.font ?? data.themeFont
    const state: PreferenceState = {
      locale, family, legacyTheme,
      mode: member(data.mode, modes) ? data.mode : defaults.mode,
      density: member(data.density, densities) ? data.density : defaults.density,
      themeFont: isThemeFont(savedFont) ? savedFont : defaults.themeFont,
      motion: member(data.motion, motions) ? data.motion : defaults.motion,
      customFont: normalizeFont(data.customFont)
    }
    if (Array.isArray(data.savedGradients)) {
      state.savedGradients = data.savedGradients.filter(validGradient)
      const active = state.savedGradients?.find(item => item.name === data.activeGradient)
      if (active && !legacyTheme && active.mode === state.mode && gradientStyles.find(s => s.id === active.style)?.family === family) {
        state.activeGradient = active.name
      }
    }
    const damaged = (data.family !== undefined && !member(data.family, families))
      || (data.mode !== undefined && !member(data.mode, modes))
      || (data.density !== undefined && !member(data.density, densities))
      || (data.motion !== undefined && !member(data.motion, motions))
      || (savedFont !== undefined && !isThemeFont(savedFont))
      || (data.customFont !== undefined && !normalizeFont(data.customFont))
      || (data.legacyTheme !== undefined && !legacyTheme)
    return { version: 2, state, damaged }
  } catch {
    return undefined
  }
}

export function resolveBrowserStorage() {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

export function createPreferenceStorage(
  storage: YokPreferencesStorage | undefined,
  key: string,
  legacyKey: string | undefined,
  defaults: PreferenceState
) {
  // 同键升级、自定义适配器、禁用存储和配额不足均不得导致旧数据丢失。
  function preserve(raw: string, suffix: string) {
    const prefix = key + suffix
    let backupKey = prefix
    let index = 0
    while (storage) {
      const existing = storage.getItem(backupKey)
      if (existing === raw) return
      if (existing === null) {
        storage.setItem(backupKey, raw)
        return
      }
      backupKey = prefix + ':' + (++index)
    }
  }

  function write(state: PreferenceState) {
    if (!storage) return false
    try {
      const raw = storage.getItem(key)
      if (raw !== null) {
        const previous = parse(raw, defaults)
        if (!previous || previous.damaged) preserve(raw, ':corrupt')
        else if (previous.version === 1) preserve(raw, ':v1')
      }
      const { themeFont, ...selection } = state
      storage.setItem(key, JSON.stringify({ version: 2, ...selection, font: themeFont }))
      return true
    } catch {
      // 备份失败时跳过覆盖，供存储恢复后重试。
      return false
    }
  }

  function load() {
    try {
      const raw = storage?.getItem(key)
      const current = raw != null ? parse(raw, defaults) : undefined
      if (current) {
        if (current.version === 1) write(current.state)
        return current.state
      }
      const legacyRaw = legacyKey && storage?.getItem(legacyKey)
      const legacy = legacyRaw ? parse(legacyRaw, defaults) : undefined
      if (legacy?.version === 1) {
        write(legacy.state)
        return legacy.state
      }
    } catch {
      // 浏览器可能禁止访问 localStorage。渲染和交互继续使用内存。
    }
    return defaults
  }

  function reset() {
    if (!storage) return
    try {
      if (legacyKey && legacyKey !== key) {
        const legacy = storage.getItem(legacyKey)
        if (legacy !== null && parse(legacy, defaults)?.version === 1) storage.removeItem(legacyKey)
      }
      const raw = storage.getItem(key)
      if (raw !== null) {
        const current = parse(raw, defaults)
        if (!current || current.damaged) preserve(raw, ':corrupt')
      }
      storage.removeItem(key)
    } catch {
      // 若清理旧键失败，尽量用显式默认快照防止下次启动重复迁移。
      write(defaults)
    }
  }

  return {
    load,
    write,
    reset,
    decode: (raw: string | null) => raw === null ? defaults : parse(raw, defaults)?.state ?? defaults
  }
}
