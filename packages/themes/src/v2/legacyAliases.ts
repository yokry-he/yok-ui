import { createThemeVars } from '../createThemeVars'
import { yokLight } from '../tokens'
import { toKebabCase } from './naming'

const colorCanonicalVariables: Readonly<Record<string, string>> = Object.freeze({
  primary: '--yok-semantic-action-primary-default',
  primarySoft: '--yok-primitive-color-brand-soft',
  accentPink: '--yok-primitive-color-accent-pink',
  accentBlue: '--yok-primitive-color-accent-blue',
  accentYellow: '--yok-primitive-color-accent-yellow',
  surface: '--yok-semantic-surface-default',
  surfaceMuted: '--yok-semantic-surface-muted',
  text: '--yok-semantic-text-primary',
  textMuted: '--yok-semantic-text-muted',
  border: '--yok-semantic-border-default',
  danger: '--yok-semantic-status-danger',
  warning: '--yok-semantic-status-warning',
  success: '--yok-semantic-status-success'
})

const primitiveCanonicalVariables: Readonly<Record<string, Readonly<Record<string, string>>>> = Object.freeze({
  radius: Object.freeze({
    xs: '--yok-primitive-radius-xs',
    sm: '--yok-primitive-radius-sm',
    md: '--yok-primitive-radius-md',
    lg: '--yok-primitive-radius-lg',
    xl: '--yok-primitive-radius-xl'
  }),
  space: Object.freeze(Object.fromEntries(
    ['1', '2', '3', '4', '5', '6'].map((token) => [token, `--yok-primitive-spacing-${token}`])
  )),
  shadow: Object.freeze({
    soft: '--yok-primitive-shadow-raised',
    pop: '--yok-primitive-shadow-overlay'
  }),
  motion: Object.freeze({
    fast: '--yok-primitive-motion-transition-fast',
    normal: '--yok-primitive-motion-transition-normal'
  }),
  zIndex: Object.freeze({
    tooltip: '--yok-primitive-z-index-tooltip',
    floating: '--yok-primitive-z-index-floating',
    drawer: '--yok-primitive-z-index-drawer',
    modal: '--yok-primitive-z-index-modal',
    toast: '--yok-primitive-z-index-toast'
  })
})

function toKebabLegacyVariableName(variableName: string): string {
  const suffix = variableName.slice('--yok-'.length)
  return `--yok-${suffix.split('-').map(toKebabCase).join('-')}`
}

function getCanonicalVariable(group: string, token: string): string {
  if (group === 'color') {
    const canonical = colorCanonicalVariables[token]
    if (!canonical) throw new Error(`V1 颜色 Token "${token}" 缺少 V2 兼容映射。`)
    return canonical
  }

  const canonical = primitiveCanonicalVariables[group]?.[token]
  if (!canonical) throw new Error(`V1 Token "${group}.${token}" 缺少 V2 兼容映射。`)

  return canonical
}

export function createLegacyVariableAliases(): Record<string, string> {
  const aliases: Record<string, string> = {}

  for (const legacyName of Object.keys(createThemeVars(yokLight))) {
    const [group, ...tokenParts] = legacyName.slice('--yok-'.length).split('-')
    const token = tokenParts.join('-')
    const canonical = getCanonicalVariable(group, token)

    aliases[legacyName] = `var(${canonical})`
    aliases[toKebabLegacyVariableName(legacyName)] = `var(${canonical})`
  }

  return aliases
}
