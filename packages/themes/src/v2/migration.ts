import { createDefaultThemeDraft } from './defaults'
import { cloneThemeData } from './clone'
import type { YokThemeDraft, YokThemeSelection } from './types'
import type { YokThemeName, YokThemeTokens } from '../tokens'

const legacyThemeSelections: Readonly<Record<YokThemeName, YokThemeSelection>> = Object.freeze({
  'yok-light': { family: 'verdant', mode: 'light' },
  'yok-clean': { family: 'editorial', mode: 'light' },
  'yok-candy': { family: 'candy-lab', mode: 'light' },
  'yok-mint': { family: 'verdant', mode: 'light' },
  'yok-ocean': { family: 'aurora', mode: 'light' },
  'yok-sakura': { family: 'candy-lab', mode: 'light' },
  'yok-lavender': { family: 'candy-lab', mode: 'light' },
  'yok-sunrise': { family: 'candy-lab', mode: 'light' },
  'yok-forest': { family: 'verdant', mode: 'light' },
  'yok-ink': { family: 'aurora', mode: 'dark' },
  'yok-peach': { family: 'candy-lab', mode: 'light' },
  'yok-slate': { family: 'editorial', mode: 'light' }
})

const knownGroups = new Set<keyof YokThemeTokens>(['color', 'radius', 'space', 'shadow', 'motion', 'zIndex'])

const mappedTokenKeys: Readonly<Record<keyof YokThemeTokens, ReadonlySet<string>>> = Object.freeze({
  color: new Set([
    'primary', 'primarySoft', 'accentPink', 'accentBlue', 'accentYellow',
    'surface', 'surfaceMuted', 'text', 'textMuted', 'border', 'danger', 'warning', 'success'
  ]),
  radius: new Set(['xs', 'sm', 'md', 'lg', 'xl']),
  space: new Set(['1', '2', '3', '4', '5', '6']),
  shadow: new Set(['soft', 'pop']),
  motion: new Set(['fast', 'normal']),
  zIndex: new Set(['tooltip', 'floating', 'drawer', 'modal', 'toast'])
})

interface LegacyExtensionResult {
  legacy: Record<string, unknown>
  warnings: string[]
}

function collectLegacyExtensions(tokens: YokThemeTokens): LegacyExtensionResult {
  const legacy: Record<string, unknown> = {}
  const warnings: string[] = []
  const source = tokens as unknown as Record<string, unknown>

  for (const [group, groupValue] of Object.entries(source)) {
    if (!knownGroups.has(group as keyof YokThemeTokens)) {
      legacy[group] = cloneThemeData(groupValue)
      warnings.push(`旧主题自定义分组 "${group}" 已保留在 extensions.legacy，请手动确认其 V2 语义。`)
      continue
    }

    if (typeof groupValue !== 'object' || groupValue === null || Array.isArray(groupValue)) continue

    const unknownTokens = Object.entries(groupValue as Record<string, unknown>)
      .filter(([token]) => !mappedTokenKeys[group as keyof YokThemeTokens].has(token))

    if (unknownTokens.length === 0) continue
    legacy[group] = Object.fromEntries(cloneThemeData(unknownTokens))
    for (const [token] of unknownTokens) {
      warnings.push(`旧主题自定义 Token "${group}.${token}" 已保留在 extensions.legacy，请手动确认其 V2 语义。`)
    }
  }

  return { legacy, warnings }
}

function extractTransitionDuration(value?: string): string | undefined {
  return value?.trim().match(/^(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)(?=\s|$)/i)?.[0]
}

export function resolveLegacyThemeName(name: YokThemeName): YokThemeSelection {
  return { ...legacyThemeSelections[name] }
}

export function migrateThemeV1(tokens: YokThemeTokens, sourceName: YokThemeName = 'yok-light'): YokThemeDraft {
  const selection = resolveLegacyThemeName(sourceName)
  const { legacy, warnings } = collectLegacyExtensions(tokens)
  const fastDuration = extractTransitionDuration(tokens.motion.fast)
  const normalDuration = extractTransitionDuration(tokens.motion.normal)

  if (tokens.motion.fast !== undefined && !fastDuration) {
    warnings.push('旧主题 Token "motion.fast" 无法可靠抽取纯时长；完整值已保留在 transition，duration 沿用主题家族默认值。')
  }
  if (tokens.motion.normal !== undefined && !normalDuration) {
    warnings.push('旧主题 Token "motion.normal" 无法可靠抽取纯时长；完整值已保留在 transition，duration 沿用主题家族默认值。')
  }

  return {
    ...createDefaultThemeDraft(),
    ...selection,
    overrides: {
      primitive: {
        color: {
          brand: { soft: tokens.color.primarySoft },
          accent: {
            pink: tokens.color.accentPink,
            blue: tokens.color.accentBlue,
            yellow: tokens.color.accentYellow
          }
        },
        radius: cloneThemeData(tokens.radius),
        spacing: cloneThemeData(tokens.space),
        shadow: {
          raised: tokens.shadow.soft,
          overlay: tokens.shadow.pop
        },
        motion: {
          transition: {
            fast: tokens.motion.fast,
            normal: tokens.motion.normal
          },
          ...((fastDuration || normalDuration) ? {
            duration: {
              ...(fastDuration ? { fast: fastDuration } : {}),
              ...(normalDuration ? { normal: normalDuration } : {})
            }
          } : {})
        },
        zIndex: cloneThemeData(tokens.zIndex)
      },
      semantic: {
        page: { background: tokens.color.surface },
        surface: { default: tokens.color.surface, muted: tokens.color.surfaceMuted },
        text: { primary: tokens.color.text, muted: tokens.color.textMuted },
        action: {
          primary: {
            default: tokens.color.primary,
            soft: tokens.color.primarySoft
          }
        },
        status: {
          danger: tokens.color.danger,
          warning: tokens.color.warning,
          success: tokens.color.success
        },
        border: { default: tokens.color.border }
      }
    },
    ...(Object.keys(legacy).length > 0 ? { extensions: { legacy } } : {}),
    ...(warnings.length > 0 ? { warnings } : {})
  }
}
