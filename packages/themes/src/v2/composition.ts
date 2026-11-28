import type {
  DeepPartial,
  YokThemeDefinition,
  YokThemeDensity,
  YokThemeDraft,
  YokThemeFamily,
  YokThemeFontSelection,
  YokThemeMotion,
  YokTokenReference
} from './types'
import { cloneThemeData } from './clone'

type ThemePatch = DeepPartial<YokThemeDefinition>

const fontFamilies: Readonly<Record<string, string>> = Object.freeze({
  system: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  humanist: '"Avenir Next", Avenir, "Segoe UI", ui-sans-serif, system-ui, sans-serif',
  rounded: 'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", system-ui, sans-serif',
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
  mono: 'ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace'
})

const densityPatches: Readonly<Record<YokThemeDensity, ThemePatch>> = Object.freeze({
  compact: {
    primitive: {
      spacing: { controlInline: '8px', pageSection: '24px' },
      size: { controlHeight: '32px' }
    }
  },
  standard: {
    primitive: {
      spacing: { controlInline: '12px', pageSection: '32px' },
      size: { controlHeight: '40px' }
    }
  },
  comfortable: {
    primitive: {
      spacing: { controlInline: '16px', pageSection: '40px' },
      size: { controlHeight: '48px' }
    }
  }
})

const motionPatches: Readonly<Record<YokThemeMotion, ThemePatch>> = Object.freeze({
  none: {
    primitive: {
      motion: {
        duration: { feedback: '0ms', brand: '0ms' },
        distance: { feedback: '0px', brand: '0px' }
      }
    }
  },
  subtle: {
    primitive: {
      motion: {
        duration: { feedback: '180ms', brand: '280ms' },
        distance: { feedback: '4px', brand: '8px' }
      }
    }
  },
  expressive: {
    primitive: {
      motion: {
        duration: { feedback: '260ms', brand: '420ms' },
        distance: { feedback: '6px', brand: '12px' }
      }
    }
  }
})

function isTokenReference(value: unknown): value is YokTokenReference {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && Object.keys(value).length === 1 && typeof (value as YokTokenReference).ref === 'string'
}

function isMergeableRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !isTokenReference(value)
}

/** 合并主题树。每一层均创建新对象，后传入的补丁拥有更高优先级。 */
export function mergeThemeDefinition(
  definition: YokThemeDefinition,
  ...patches: readonly ThemePatch[]
): YokThemeDefinition {
  let result: Record<string, unknown> = cloneThemeData(definition) as unknown as Record<string, unknown>

  for (const patch of patches) {
    result = mergeRecords(result, patch as Record<string, unknown>)
  }

  return result as unknown as YokThemeDefinition
}

function mergeRecords(
  base: Readonly<Record<string, unknown>>,
  patch: Readonly<Record<string, unknown>>
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...base }

  for (const [key, patchValue] of Object.entries(patch)) {
    if (patchValue === undefined) continue

    const baseValue = result[key]
    result[key] = isMergeableRecord(baseValue) && isMergeableRecord(patchValue)
      ? mergeRecords(baseValue, patchValue)
      : cloneThemeData(patchValue)
  }

  return result
}

/**
 * 合并多层可选主题覆盖。后传入的覆盖优先，TokenReference 作为完整叶子替换，
 * 所有返回分支均为新对象，适合 Provider 作用域继承。
 */
export function mergeThemeOverrides(
  ...overrides: readonly (DeepPartial<YokThemeDefinition> | undefined)[]
): DeepPartial<YokThemeDefinition> {
  let result: Record<string, unknown> = {}

  for (const override of overrides) {
    if (override === undefined) continue
    result = mergeRecords(result, override as Record<string, unknown>)
  }

  return result as DeepPartial<YokThemeDefinition>
}

export function createDensityPatch(density: YokThemeDraft['density']): ThemePatch {
  if (density === 'family') return {}
  return cloneThemeData(densityPatches[density])
}

export function createFontPatch(font: YokThemeFontSelection): ThemePatch {
  if (font === 'family') return {}

  const normalizedFont = font.trim()
  const family = fontFamilies[normalizedFont] ?? normalizedFont

  return {
    primitive: {
      typography: { fontFamily: family }
    }
  }
}

export function createMotionPatch(motion: YokThemeMotion): ThemePatch {
  return cloneThemeData(motionPatches[motion])
}

export function composeThemeDraft(draft: YokThemeDraft, family: YokThemeFamily): YokThemeDefinition {
  if (draft.family !== family.id) {
    throw new Error(`主题家族不匹配：草稿要求 "${draft.family}"，实际传入 "${family.id}"。`)
  }

  return mergeThemeDefinition(
    family.modes[draft.mode],
    createDensityPatch(draft.density),
    createFontPatch(draft.font),
    createMotionPatch(draft.motion),
    draft.overrides
  )
}
