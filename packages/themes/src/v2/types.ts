import type { DeepReadonly } from './deepFreeze'

import type { LightSkinId } from './families/lightSkins'

export type YokThemeFamilyId = LightSkinId | 'verdant' | 'editorial' | 'aurora' | 'candy-lab'

export type YokThemeMode = 'light' | 'dark' | 'high-contrast'

/** `family` 表示保留主题家族定义的默认密度。 */
export type YokThemeDensity = 'compact' | 'standard' | 'comfortable'

export type YokThemeDensitySelection = 'family' | YokThemeDensity

export type YokThemeFontPreset = 'system' | 'humanist' | 'rounded' | 'serif' | 'mono'

export type YokThemeFontSelection = 'family' | YokThemeFontPreset

export type YokThemeMotion = 'none' | 'subtle' | 'expressive'

export interface YokTokenReference {
  ref: string
}

export type YokTokenValue = string | number | YokTokenReference

export interface YokTokenTree {
  [key: string]: YokTokenValue | YokTokenTree
}

/**
 * 动效 Token 同时区分基础控件过渡与非必要的品牌、反馈动效。
 * 动效偏好只调整后两者，避免改变所有组件的基础交互节奏。
 */
export interface YokPrimitiveMotionTokens extends YokTokenTree {
  duration: YokTokenTree & {
    fast: YokTokenValue
    normal: YokTokenValue
    slow: YokTokenValue
    feedback: YokTokenValue
    brand: YokTokenValue
  }
  transition: YokTokenTree & {
    fast: YokTokenValue
    normal: YokTokenValue
  }
  distance: YokTokenTree & {
    feedback: YokTokenValue
    brand: YokTokenValue
  }
  easing: YokTokenTree
}

export interface YokPrimitiveTokens {
  color: YokTokenTree
  typography: YokTokenTree
  spacing: YokTokenTree
  size: YokTokenTree
  radius: YokTokenTree
  shadow: YokTokenTree
  border: YokTokenTree
  motion: YokPrimitiveMotionTokens
  zIndex: YokTokenTree
}

export interface YokSemanticTokens {
  page: YokTokenTree
  surface: YokTokenTree
  text: YokTokenTree
  action: YokTokenTree
  status: YokTokenTree
  border: YokTokenTree
  focus: YokTokenTree
  code: YokTokenTree
  control: YokTokenTree
}

export type YokComponentTokenOverrides = Record<string, YokTokenTree>

export type YokDocsTokens = YokTokenTree

export interface YokThemeDefinition {
  primitive: YokPrimitiveTokens
  semantic: YokSemanticTokens
  components?: YokComponentTokenOverrides
  docs?: YokDocsTokens
}

export interface YokThemeFamily {
  readonly schemaVersion: 2
  readonly id: YokThemeFamilyId
  readonly label: string
  readonly labelEn: string
  readonly description: string
  readonly defaultDensity: YokThemeDensity
  readonly defaultFont: YokThemeFontPreset
  readonly modes: Readonly<Record<YokThemeMode, DeepReadonly<YokThemeDefinition>>>
}

export interface YokThemePreset {
  id: string
  family: YokThemeFamilyId
  mode: YokThemeMode
  label: string
  labelEn: string
}

export type DeepPartial<T> = T extends YokTokenReference
  ? T
  : T extends readonly unknown[]
    ? T
    : T extends object
      ? { [Key in keyof T]?: DeepPartial<T[Key]> }
      : T

export interface YokThemeDraft {
  schemaVersion: 2
  family: YokThemeFamilyId
  mode: YokThemeMode
  density: YokThemeDensitySelection
  font: YokThemeFontSelection
  motion: YokThemeMotion
  overrides: DeepPartial<YokThemeDefinition>
  extensions?: { legacy?: Record<string, unknown> }
  warnings?: readonly string[]
}

export interface YokThemeSelection {
  family: YokThemeFamilyId
  mode: YokThemeMode
}

export interface YokCompiledTheme {
  schemaVersion: 2
  family: YokThemeFamilyId
  mode: YokThemeMode
  density: YokThemeDensity
  font: YokThemeFontPreset
  motion: YokThemeMotion
  definition: YokThemeDefinition
  variables: Record<string, string>
}
