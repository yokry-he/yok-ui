import { compareCodePoints, createThemeVariableName } from './naming'
import { composeThemeDraft } from './composition'
import { cloneThemeData } from './clone'
import type {
  YokCompiledTheme,
  YokThemeDefinition,
  YokThemeDensity,
  YokThemeFamilyId,
  YokThemeFamily,
  YokThemeDraft,
  YokThemeFontPreset,
  YokThemeMode,
  YokThemeMotion,
  YokTokenReference,
  YokTokenValue
} from './types'

export type YokThemeCompileErrorCode =
  | 'MISSING_REFERENCE'
  | 'CIRCULAR_REFERENCE'
  | 'EMPTY_TOKEN_VALUE'
  | 'NON_FINITE_NUMBER'
  | 'UNSAFE_CSS_VALUE'

export interface YokThemeCompileOptions {
  family?: YokThemeFamilyId
  mode?: YokThemeMode
  density?: YokThemeDensity
  font?: YokThemeFontPreset
  motion?: YokThemeMotion
}

export function compileThemeDraft(draft: YokThemeDraft, family: YokThemeFamily): YokCompiledTheme {
  return compileThemeDefinition(composeThemeDraft(draft, family), {
    family: draft.family,
    mode: draft.mode,
    density: draft.density === 'family' ? family.defaultDensity : draft.density,
    font: draft.font === 'family' ? family.defaultFont : draft.font,
    motion: draft.motion
  })
}

export class YokThemeCompileError extends Error {
  readonly code: YokThemeCompileErrorCode
  readonly path: string
  readonly chain: readonly string[]

  constructor(code: YokThemeCompileErrorCode, path: string, message: string, chain: readonly string[] = [path]) {
    super(message)
    this.name = 'YokThemeCompileError'
    this.code = code
    this.path = path
    this.chain = Object.freeze([...chain])
  }
}

function isTokenReference(value: unknown): value is YokTokenReference {
  return typeof value === 'object' && value !== null && 'ref' in value && typeof value.ref === 'string'
}

function isTokenValue(value: unknown): value is YokTokenValue {
  return typeof value === 'string' || typeof value === 'number' || isTokenReference(value)
}

function collectTokenValues(
  value: unknown,
  path: readonly string[],
  entries: Map<string, YokTokenValue>
): void {
  if (isTokenValue(value)) {
    entries.set(path.join('.'), value)
    return
  }

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return
  }

  for (const [key, child] of Object.entries(value)) {
    collectTokenValues(child, [...path, key], entries)
  }
}

function hasUnsafeCssSyntax(value: string): boolean {
  if (/<\s*\/\s*style/i.test(value)) return true

  let quote: '"' | "'" | undefined
  let escaped = false
  let parenthesisDepth = 0

  for (const character of value) {
    if (escaped) {
      escaped = false
      continue
    }

    if (character === '\\') {
      escaped = true
      continue
    }

    if (quote) {
      if (character === quote) quote = undefined
      continue
    }

    if (character === '"' || character === "'") {
      quote = character
      continue
    }

    if (character === '(') {
      parenthesisDepth += 1
      continue
    }

    if (character === ')') {
      parenthesisDepth = Math.max(0, parenthesisDepth - 1)
      continue
    }

    if (character === '{' || character === '}') return true
    if (character === ';' && parenthesisDepth === 0) return true
  }

  return false
}

function validateTokenValue(value: string | number, path: string): string {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new YokThemeCompileError('NON_FINITE_NUMBER', path, `Token "${path}" 必须是有限数字。`)
    }

    return String(value)
  }

  if (value.trim().length === 0) {
    throw new YokThemeCompileError('EMPTY_TOKEN_VALUE', path, `Token "${path}" 不能为空字符串。`)
  }

  if (hasUnsafeCssSyntax(value)) {
    throw new YokThemeCompileError('UNSAFE_CSS_VALUE', path, `Token "${path}" 包含不安全的 CSS 终止片段。`)
  }

  return value
}

function resolveTokenValue(
  path: string,
  entries: ReadonlyMap<string, YokTokenValue>,
  chain: readonly string[],
  sourcePath: string
): string {
  if (chain.includes(path)) {
    const cycleStart = chain.indexOf(path)
    const cycle = [...chain.slice(cycleStart), path]
    throw new YokThemeCompileError(
      'CIRCULAR_REFERENCE',
      cycle[0],
      `检测到循环 Token 引用：${cycle.join(' -> ')}`,
      cycle
    )
  }

  const value = entries.get(path)
  if (value === undefined) {
    const missingChain = [...chain, path]
    throw new YokThemeCompileError(
      'MISSING_REFERENCE',
      sourcePath,
      `Token 引用链缺少目标：${missingChain.join(' -> ')}`,
      missingChain
    )
  }

  if (isTokenReference(value)) {
    return resolveTokenValue(value.ref, entries, [...chain, path], sourcePath)
  }

  return validateTokenValue(value, path)
}

export function compileThemeDefinition(
  definition: YokThemeDefinition,
  options: YokThemeCompileOptions = {}
): YokCompiledTheme {
  const entries = new Map<string, YokTokenValue>()
  collectTokenValues(definition, [], entries)

  const variableEntries = [...entries.keys()]
    .map((path) => [createThemeVariableName(path), resolveTokenValue(path, entries, [], path)] as const)
    .sort(([left], [right]) => compareCodePoints(left, right))

  return {
    schemaVersion: 2,
    family: options.family ?? 'verdant',
    mode: options.mode ?? 'light',
    density: options.density ?? 'standard',
    font: options.font ?? 'system',
    motion: options.motion ?? 'subtle',
    definition: cloneThemeData(definition),
    variables: Object.fromEntries(variableEntries)
  }
}
