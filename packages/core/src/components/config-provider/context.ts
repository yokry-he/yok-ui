import { computed, inject, type ComputedRef, type InjectionKey } from 'vue'
import {
  cloneThemeData,
  compileThemeDraft,
  createDefaultThemeDraft,
  createLegacyVariableAliases,
  createThemeVars,
  getThemeFamily,
  mergeThemeOverrides,
  migrateThemeV1,
  resolveLegacyThemeName,
  yokCandy,
  yokClean,
  yokForest,
  yokInk,
  yokLavender,
  yokLight,
  yokMint,
  yokOcean,
  yokPeach,
  yokSakura,
  yokSlate,
  yokSunrise,
  type DeepPartial,
  type YokCompiledTheme,
  type YokThemeDefinition,
  type YokThemeDensity,
  type YokThemeDensitySelection,
  type YokThemeFamilyId,
  type YokThemeFontPreset,
  type YokThemeFontSelection,
  type YokThemeMode,
  type YokThemeMotion,
  type YokThemeName,
  type YokThemeTokens
} from '@yok-ui/themes'
import type {
  YButtonNativeType,
  YButtonType,
  YButtonVariant
} from '../button/types'
import {
  isYokFontPreset,
  resolveYokFontFamily,
  type YokFontInput
} from './fonts'
import {
  resolveYokLocale,
  translateYokLocale,
  type YokLocale,
  type YokLocaleDirection,
  type YokLocaleInput,
  type YokLocaleParams
} from './locale'

export type YokConfigSize = 'sm' | 'md' | 'lg'
export type YokConfigDensity = 'comfortable' | 'compact'
export type YokConfigDirection = YokLocaleDirection | 'auto'

export interface YokButtonConfig {
  type?: YButtonType
  variant?: YButtonVariant
  nativeType?: YButtonNativeType
  plain?: boolean
  text?: boolean
  round?: boolean
  dashed?: boolean
  autoInsertSpace?: boolean
}

export interface YokConfigContext {
  size: ComputedRef<YokConfigSize>
  density: ComputedRef<YokConfigDensity>
  locale: ComputedRef<string>
  localePack: ComputedRef<YokLocale>
  directionMode: ComputedRef<YokConfigDirection>
  direction: ComputedRef<YokLocaleDirection>
  namespace: ComputedRef<string>
  theme: ComputedRef<YokThemeName>
  themeFamily: ComputedRef<YokThemeFamilyId>
  themeMode: ComputedRef<YokThemeMode>
  themeDensitySelection: ComputedRef<YokThemeDensitySelection>
  configuredFont: ComputedRef<YokFontInput | undefined>
  themeDensity: ComputedRef<YokThemeDensity>
  themeFont: ComputedRef<YokThemeFontPreset>
  themeMotion: ComputedRef<YokThemeMotion>
  legacyOverrides: ComputedRef<DeepPartial<YokThemeDefinition> | undefined>
  themeOverrides: ComputedRef<DeepPartial<YokThemeDefinition>>
  compiledTheme: ComputedRef<YokCompiledTheme>
  themeVariables: ComputedRef<Readonly<Record<string, string>>>
  themeV2Active: ComputedRef<boolean>
  font: ComputedRef<YokFontInput>
  fontFamily: ComputedRef<string>
  zIndexBase: ComputedRef<number | undefined>
  zIndex: ComputedRef<number>
  tokens: ComputedRef<YokThemeTokens | undefined>
  effectiveLegacyTokens: ComputedRef<YokThemeTokens>
  button: ComputedRef<Readonly<YokButtonConfig>>
  t: (key: string, params?: YokLocaleParams) => string
}

export interface YokConfigProviderProps {
  size?: YokConfigSize
  density?: YokConfigDensity
  locale?: YokLocaleInput
  direction?: YokConfigDirection
  namespace?: string
  theme?: YokThemeName
  themeFamily?: YokThemeFamilyId
  themeMode?: YokThemeMode
  themeDensity?: YokThemeDensitySelection
  themeFont?: YokThemeFontSelection
  themeMotion?: YokThemeMotion
  themeOverrides?: DeepPartial<YokThemeDefinition>
  font?: YokFontInput
  zIndex?: number
  tokens?: YokThemeTokens
  button?: YokButtonConfig
}

export type YokConfigOptions = YokConfigProviderProps

export const defaultYokConfig = Object.freeze({
  size: 'md',
  density: 'comfortable',
  locale: 'zh-CN',
  direction: 'auto',
  namespace: 'yok',
  theme: 'yok-light',
  font: 'system',
  zIndex: 2000,
  button: Object.freeze({})
} satisfies Required<Pick<YokConfigProviderProps,
  | 'size'
  | 'density'
  | 'locale'
  | 'direction'
  | 'namespace'
  | 'theme'
  | 'font'
  | 'zIndex'
  | 'button'
>>)

export const yokConfigInjectionKey: InjectionKey<YokConfigContext> = Symbol('yok-config')

const legacyThemeTokens: Readonly<Record<YokThemeName, YokThemeTokens>> = Object.freeze({
  'yok-light': yokLight,
  'yok-clean': yokClean,
  'yok-candy': yokCandy,
  'yok-mint': yokMint,
  'yok-ocean': yokOcean,
  'yok-sakura': yokSakura,
  'yok-lavender': yokLavender,
  'yok-sunrise': yokSunrise,
  'yok-forest': yokForest,
  'yok-ink': yokInk,
  'yok-peach': yokPeach,
  'yok-slate': yokSlate
})

function mergeLegacyTokens(base: YokThemeTokens, patch?: YokThemeTokens): YokThemeTokens {
  if (!patch) return cloneThemeData(base)

  return {
    color: { ...base.color, ...patch.color },
    radius: { ...base.radius, ...patch.radius },
    space: { ...base.space, ...patch.space },
    shadow: { ...base.shadow, ...patch.shadow },
    motion: { ...base.motion, ...patch.motion },
    zIndex: { ...base.zIndex, ...patch.zIndex }
  }
}

function hasV2ThemeOptions(options: YokConfigOptions): boolean {
  return options.themeFamily !== undefined
    || options.themeMode !== undefined
    || options.themeDensity !== undefined
    || options.themeFont !== undefined
    || options.themeMotion !== undefined
    || options.themeOverrides !== undefined
}

export function createYokConfigContext(
  options: YokConfigOptions = {},
  parent?: YokConfigContext
): YokConfigContext {
  const size = computed(() => options.size ?? parent?.size.value ?? defaultYokConfig.size)
  const localePack = computed(() =>
    options.locale === undefined
      ? parent?.localePack.value ?? resolveYokLocale(defaultYokConfig.locale)
      : resolveYokLocale(options.locale)
  )
  const locale = computed(() => localePack.value.name)
  const directionMode = computed(() =>
    options.direction ?? parent?.directionMode.value ?? defaultYokConfig.direction
  )
  const direction = computed<YokLocaleDirection>(() =>
    directionMode.value === 'auto' ? localePack.value.direction : directionMode.value
  )
  const namespace = computed(() =>
    options.namespace ?? parent?.namespace.value ?? defaultYokConfig.namespace
  )
  const theme = computed(() => options.theme ?? parent?.theme.value ?? defaultYokConfig.theme)
  const effectiveLegacyTokens = computed<YokThemeTokens>(() => {
    if (options.theme !== undefined) {
      return mergeLegacyTokens(legacyThemeTokens[options.theme], options.tokens)
    }

    if (options.tokens !== undefined) {
      const base = parent?.effectiveLegacyTokens.value ?? legacyThemeTokens[theme.value]
      return mergeLegacyTokens(base, options.tokens)
    }

    return cloneThemeData(parent?.effectiveLegacyTokens.value ?? legacyThemeTokens[theme.value])
  })
  const themeV2Active = computed(() => hasV2ThemeOptions(options)
    || (options.theme === undefined && parent?.themeV2Active.value === true))
  const themeOverrides = computed<DeepPartial<YokThemeDefinition>>(() => mergeThemeOverrides(
    options.theme !== undefined && options.themeFamily === undefined ? undefined : parent?.themeOverrides.value,
    options.tokens && options.theme === undefined && options.themeFamily === undefined
      ? migrateThemeV1(options.tokens, theme.value).overrides : undefined,
    options.themeOverrides
  ))
  // 继承用户的选择，保留家族原生尺寸；已解析的密度名再次编译会套用预设补丁。
  const themeDensitySelection = computed(() => options.themeDensity ?? options.density
    ?? parent?.themeDensitySelection.value ?? 'family')
  const configuredFont = computed(() => options.themeFont === 'family' ? undefined
    : options.themeFont ?? options.font ?? parent?.configuredFont.value)
  const legacySelection = computed(() => resolveLegacyThemeName(theme.value))
  const themeFamily = computed(() => options.themeFamily
    ?? (options.theme === undefined ? parent?.themeFamily.value : undefined) ?? legacySelection.value.family)
  const themeMode = computed(() => options.themeMode
    ?? (options.theme === undefined ? parent?.themeMode.value : undefined) ?? legacySelection.value.mode)
  const legacyOverrides = computed(() => {
    // 换家族或模式后使用新调色板。仅改轴（如动效）时保留当前皮肤的兼容补丁。
    if (options.themeFamily !== undefined || (options.themeMode !== undefined
      && options.themeMode !== (parent?.themeMode.value ?? legacySelection.value.mode))) return undefined
    if (options.theme !== undefined || !parent) {
      return migrateThemeV1(effectiveLegacyTokens.value, theme.value).overrides
    }
    return parent.legacyOverrides.value
  })
  const zIndexBase = computed(() => options.zIndex ?? parent?.zIndexBase.value)
  const zIndex = computed(() => zIndexBase.value ?? defaultYokConfig.zIndex)
  const themeMotion = computed(() => options.themeMotion ?? parent?.themeMotion.value ?? 'subtle')
  const compiledTheme = computed<YokCompiledTheme>(() => {
    if (parent && !hasV2ThemeOptions(options) && options.theme === undefined && options.tokens === undefined
      && options.density === undefined && options.font === undefined && options.zIndex === undefined) return parent.compiledTheme.value

    const defaults = createDefaultThemeDraft()
    const draft = {
      ...defaults,
      family: themeFamily.value,
      mode: themeMode.value,
      density: themeDensitySelection.value,
      font: configuredFont.value && isYokFontPreset(configuredFont.value) ? configuredFont.value : defaults.font,
      motion: themeMotion.value,
      overrides: mergeThemeOverrides(legacyOverrides.value, themeOverrides.value,
        zIndexBase.value === undefined ? undefined : { primitive: { zIndex: {
          sticky: zIndex.value, tooltip: zIndex.value, dropdown: zIndex.value + 100,
          floating: zIndex.value + 100, drawer: zIndex.value + 900,
          modal: zIndex.value + 1000, toast: zIndex.value + 2000
        } } })
    }
    return compileThemeDraft(draft, getThemeFamily(draft.family))
  })
  const themeDensity = computed(() => compiledTheme.value.density)
  const themeFont = computed(() => compiledTheme.value.font)
  const density = computed(() => themeV2Active.value
    ? themeDensity.value === 'compact' ? 'compact' : 'comfortable'
    : options.density ?? parent?.density.value ?? defaultYokConfig.density)
  const font = computed(() => configuredFont.value ?? (themeV2Active.value ? themeFont.value : defaultYokConfig.font))
  const fontFamily = computed(() => themeV2Active.value && (!configuredFont.value || isYokFontPreset(configuredFont.value))
    ? compiledTheme.value.variables['--yok-primitive-typography-font-family']
    : resolveYokFontFamily(font.value))
  const themeVariables = computed(() => ({
    ...compiledTheme.value.variables,
    '--yok-primitive-typography-font-family': fontFamily.value
  }))
  const tokens = computed(() => options.tokens ?? parent?.tokens.value)
  const button = computed<Readonly<YokButtonConfig>>(() => Object.freeze({
    ...parent?.button.value,
    ...options.button
  }))

  return {
    size,
    density,
    locale,
    localePack,
    directionMode,
    direction,
    namespace,
    theme,
    themeFamily,
    themeMode,
    themeDensitySelection,
    configuredFont,
    themeDensity,
    themeFont,
    themeMotion,
    themeOverrides,
    legacyOverrides,
    compiledTheme,
    themeVariables,
    themeV2Active,
    font,
    fontFamily,
    zIndexBase,
    zIndex,
    tokens,
    effectiveLegacyTokens,
    button,
    t: (key, params) => translateYokLocale(localePack.value, key, params)
  }
}

export function createDefaultYokConfig(): YokConfigContext {
  return createYokConfigContext()
}

export function useYokConfig(fallbackFactory: () => YokConfigContext = createDefaultYokConfig) {
  return inject(yokConfigInjectionKey, fallbackFactory, true)
}

const legacyVariableAliases = createLegacyVariableAliases()

/** Provider 和全局 DOM 使用同一份变量，局部 Portal 通过 CSS 继承这些值。 */
export function resolveYokScopeStyle(config: YokConfigContext): Record<string, string> {
  return {
    ...config.themeVariables.value,
    ...createThemeVars(config.effectiveLegacyTokens.value),
    ...legacyVariableAliases,
    '--yok-font-family': config.fontFamily.value,
    '--yok-z-index-base': String(config.zIndex.value),
    '--yok-zIndex-popover': 'var(--yok-primitive-z-index-floating)',
    '--yok-z-index-popover': 'var(--yok-primitive-z-index-floating)'
  }
}
