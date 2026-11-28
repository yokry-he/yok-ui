import { z } from 'zod'
import {
  themeFamilies, compileThemeDraft, createThemeVariableName, getThemeFamily, migrateThemeV1, YokThemeCompileError,
  yokCandy, yokClean, yokForest, yokInk, yokLavender, yokLight, yokMint, yokOcean, yokPeach, yokSakura, yokSlate, yokSunrise,
  type YokCompiledTheme, type YokThemeDraft, type YokThemeName, type YokThemeTokens
} from '@yok-ui/themes'

export interface DraftIssue { path: string; message: string }
export type DraftResult = { ok: true; draft: YokThemeDraft } | { ok: false; issues: DraftIssue[] }
export const MAX_DRAFT_BYTES = 128 * 1024
const unsafeKeys = new Set(['__proto__', 'prototype', 'constructor', ...Object.getOwnPropertyNames(Object.prototype)])
const tokenName = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/
const tokenLayers = ['primitive', 'semantic', 'components', 'docs']
const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

export function isTokenPath(path: string) {
  const parts = path.split('.')
  return parts.length >= 2 && parts.length <= 12 && tokenLayers.includes(parts[0])
    && parts.every(part => tokenName.test(part) && !unsafeKeys.has(part))
}

export function stableJson(value: unknown, space?: number): string {
  return JSON.stringify(value, (_, item: unknown) =>
    isRecord(item) ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item, space)
}

class InputError extends Error {
  constructor(readonly path: string, message: string) { super(message) }
}

/** 先限定原始 JSON 规模、深度和键名，再交给递归 Schema、合并与编译逻辑。 */
function checkInput(value: unknown) {
  let count = 0
  let textLength = 0
  function visit(item: unknown, path: string[], ancestors: Set<object>) {
    if (++count > 5000 || path.length > 20) throw new InputError(path.join('.'), '主题结构过深或字段过多。')
    if (typeof item === 'string') textLength += item.length
    if (textLength > MAX_DRAFT_BYTES) throw new InputError(path.join('.'), '草稿超过 128 KiB，请缩小后重试。')
    if (item === null || ['string', 'boolean'].includes(typeof item) || (typeof item === 'number' && Number.isFinite(item))) return
    if (!item || typeof item !== 'object' || (!Array.isArray(item) && ![Object.prototype, null].includes(Object.getPrototypeOf(item)))) {
      throw new InputError(path.join('.'), '请输入普通 JSON 数据。')
    }
    if (ancestors.has(item)) throw new InputError(path.join('.'), '草稿包含循环对象。')
    ancestors.add(item)
    for (const [key, child] of Object.entries(item)) {
      if (unsafeKeys.has(key) || key.length > 128) throw new InputError([...path, key].join('.'), '该字段名称不可用于主题。')
      textLength += key.length
      visit(child, [...path, key], ancestors)
    }
    ancestors.delete(item)
  }
  visit(value, [], new Set())
}

const dict = z.record(z.string(), z.unknown())
const groups = (names: string[]) => z.strictObject(Object.fromEntries(names.map(k => [k, dict.optional()])))
const baseGroups = getThemeFamily('verdant').modes.light
const schema = z.strictObject({
  schemaVersion: z.literal(2),
  family: z.enum(themeFamilies.map(item => item.id)),
  mode: z.enum(['light', 'dark', 'high-contrast']),
  density: z.enum(['family', 'compact', 'standard', 'comfortable']),
  font: z.enum(['family', 'system', 'humanist', 'rounded', 'serif', 'mono']),
  motion: z.enum(['none', 'subtle', 'expressive']),
  overrides: z.strictObject({
    primitive: groups(Object.keys(baseGroups.primitive)).optional(),
    semantic: groups(Object.keys(baseGroups.semantic)).optional(),
    components: z.record(z.string(), dict).optional(), docs: dict.optional()
  }),
  extensions: z.strictObject({ legacy: dict.optional() }).optional(),
  warnings: z.array(z.string().max(512)).max(128).optional()
})
const legacyThemes: Record<YokThemeName, YokThemeTokens> = {
  'yok-light': yokLight, 'yok-clean': yokClean, 'yok-candy': yokCandy, 'yok-mint': yokMint,
  'yok-ocean': yokOcean, 'yok-sakura': yokSakura, 'yok-lavender': yokLavender, 'yok-sunrise': yokSunrise,
  'yok-forest': yokForest, 'yok-ink': yokInk, 'yok-peach': yokPeach, 'yok-slate': yokSlate
}
const legacySignatures = new Map(Object.entries(legacyThemes).map(([name, theme]) => [stableJson(theme), name as YokThemeName]))
const legacyGroups = Object.fromEntries(Object.entries(yokLight).map(([group, tokens]) => [
  group, z.object(Object.fromEntries(Object.keys(tokens).map(key => [key, z.string().min(1).max(256)]))).catchall(z.unknown())
]))
const legacySchema = z.object(legacyGroups).catchall(z.unknown())

const namedLegacySchema = z.strictObject({
  schemaVersion: z.literal(1).optional(), name: z.string().min(1).max(64), tokens: legacySchema
})

function parseLegacy(source: Record<string, unknown>): DraftResult {
  let input: unknown = source
  let name: string | undefined
  if ('tokens' in source) {
    const envelope = namedLegacySchema.safeParse(source)
    if (!envelope.success) return { ok: false, issues: [{ path: 'tokens', message: '旧主题清单需要 name 和完整的 tokens 对象。' }] }
    name = envelope.data.name
    input = envelope.data.tokens
  } else {
    const { name: rawName, schemaVersion: _version, ...tokens } = source
    if (typeof rawName === 'string') name = rawName
    input = tokens
  }
  const checked = legacySchema.safeParse(input)
  if (!checked.success) return { ok: false, issues: checked.error.issues.map(i => ({
    path: i.path.join('.'), message: '请提供完整的 V1 主题分组与字符串值。'
  })) }
  // 完整签名避免将恰好具有相同品牌色的自定义主题误判为内置主题。
  const known = name && Object.hasOwn(legacyThemes, name) ? name as YokThemeName : legacySignatures.get(stableJson(checked.data))
  const draft = migrateThemeV1(checked.data as unknown as YokThemeTokens, known ?? 'yok-light')
  if (!known) draft.warnings = [...(draft.warnings ?? []), '此自定义 V1 主题未匹配内置名称或完整预设，已采用青岚（日间）作为迁移基础。']
  return { ok: true, draft }
}

const colorToken = /^(primitive\.color\.|semantic\.(text|surface|status|action)\.|semantic\.page\.background$|semantic\.code\.|semantic\.border\.default$)|(?:[Cc]olor|[Bb]ackground)$|^components\.tooltip\.text$/
const lengthToken = /^primitive\.(radius|spacing|size)\.|^primitive\.(typography\.fontSize|motion\.distance)\.|^semantic\.control\.|(?:Width|Height|Offset|Gap|Padding|Radius|\.width)$/
const lengthValue = /^(?:0|(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|%|vw|vh|ch))$/i
const decimal = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/
function isColor(value: string) {
  if (/^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|transparent|currentColor|black|white|red|blue|green)$/i.test(value)) return true
  const match = /^(rgb|rgba|hsl|hsla)\(([^()]+)\)$/i.exec(value)
  if (!match) return false
  const hsl = /^hsl/i.test(match[1])
  let channels: string[]
  let alpha: string | undefined
  if (match[2].includes(',')) {
    channels = match[2].split(',').map(value => value.trim())
    if (channels.length === 4) alpha = channels.pop()
  } else {
    const parts = match[2].split('/')
    if (parts.length > 2) return false
    channels = parts[0].trim().split(/\s+/)
    alpha = parts[1]?.trim()
  }
  if (channels.length !== 3 || (alpha !== undefined && !decimal.test(alpha.replace(/%$/, '')))) return false
  if (hsl) return decimal.test(channels[0].replace(/(?:deg|grad|rad|turn)$/i, ''))
    && channels.slice(1).every(value => value.endsWith('%') && decimal.test(value.slice(0, -1)))
  if (match[2].includes(',') && channels.some(value => value.endsWith('%') !== channels[0].endsWith('%'))) return false
  return channels.every(value => decimal.test(value.replace(/%$/, '')))
}

function isShadow(value: string) {
  if (value === 'none') return true
  return value.split(/,(?![^()]*\))/).every(layer => {
    const terms = layer.trim().match(/[^\s(]+(?:\([^()]*\))?/g) ?? []
    const lengths = terms.filter(term => /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem)$|^0$/.test(term))
    const colors = terms.filter(isColor)
    const inset = terms.filter(term => term === 'inset')
    return lengths.length >= 2 && lengths.length <= 4 && colors.length <= 1 && inset.length <= 1
      && !(lengths[2]?.startsWith('-')) && terms.length === lengths.length + colors.length + inset.length
  })
}

function isEasing(value: string) {
  if (/^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end)$/.test(value)) return true
  const bezier = /^cubic-bezier\(([^()]+)\)$/.exec(value)
  if (bezier) {
    const values = bezier[1].split(',').map(v => v.trim())
    return values.length === 4 && values.every(n => decimal.test(n))
      && [values[0], values[2]].every(n => Number(n) >= 0 && Number(n) <= 1)
  }
  return /^steps\([1-9]\d*(?:,\s*(?:start|end|jump-start|jump-end|jump-none|jump-both))?\)$/.test(value)
}
const allowedFunctions = new Set(['rgb', 'rgba', 'hsl', 'hsla', 'cubic-bezier', 'steps', 'calc', 'min', 'max', 'clamp'])
const numericToken = /^primitive\.(?:zIndex|typography\.(?:fontWeight|lineHeight))\./
const durationToken = /^primitive\.motion\.duration\./

function checkValue(path: string, value: string) {
  const fail = (message: string): never => { throw new InputError('overrides.' + path, message) }
  if (!value.trim() || value.length > 256 || /[;{}<>\\@!:*\x00-\x1f\x7f]/.test(value)) {
    fail('请输入 1 至 256 个字符的安全 CSS 值。')
  }
  // 仅在材质 Token 中接受无嵌套函数、纯色标的静态渐变，支持生成的皮肤往返导入。
  if (['semantic.page.image', 'semantic.surface.image', 'semantic.action.selected.image', 'components.button.primaryImage'].includes(path) && (value === 'none' || value.includes('gradient('))) {
    if (value === 'none') return
    const layers = value.split(/\)\s*,\s*/)
    const valid = layers.every((layer, index) => {
      const body = index === layers.length - 1 ? layer.replace(/\)$/, '') : layer
      const match = /^(linear|radial)-gradient\(([^()]+)$/.exec(body)
      if (!match) return false
      const [direction, ...stops] = match[2].split(',').map(term => term.trim())
      const axis = match[1] === 'linear' ? /^-?\d+deg$/ : /^ellipse at -?\d+% -?\d+%$/
      return axis.test(direction) && stops.length >= 2 && stops.every(stop => /^(?:transparent|#(?:[a-f\d]{6}|[a-f\d]{8}))(?: \d+(?:\.\d+)?%)?$/i.test(stop))
    })
    if (!valid || !value.endsWith(')')) fail('请输入静态线性或径向渐变。')
    return
  }
  const functions = [...value.matchAll(/([a-z0-9_-]+)\s*\(/gi)].map(m => m[1].toLowerCase())
  if (functions.some(fn => !allowedFunctions.has(fn))) fail('此 CSS 函数不受支持，请使用静态值或结构化 Token 引用。')
  let depth = 0
  let quote = ''
  for (const char of value) {
    if (quote) {
      if (quote === char) quote = ''
      continue
    }
    if (char === '"' || char === "'") { quote = char; continue }
    if (char === '(') depth++
    if (char === ')' && --depth < 0) fail('请检查 CSS 括号。')
  }
  if (quote || depth !== 0) fail('请检查 CSS 引号和括号。')
  if (colorToken.test(path) && !isColor(value)) fail('请输入合法颜色，例如六位十六进制颜色。')
  if (lengthToken.test(path) && !lengthValue.test(value)) fail('请输入具有受支持单位的非负长度，例如 8px。')
  if ((path.startsWith('primitive.shadow.') || path.endsWith('Shadow')) && !isShadow(value)) fail('请输入阴影偏移、模糊半径和颜色，或使用 none。')
  if (path.startsWith('primitive.motion.easing.') && !isEasing(value)) fail('请输入有效的缓动关键字、cubic-bezier 或 steps。')
  if (numericToken.test(path) && !/^\d+(?:\.\d+)?$/.test(value)) fail('请输入非负数字。')
  if (durationToken.test(path) && !/^(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)$/.test(value)) fail('请输入以 ms 或 s 表示的时长。')
  if (path.endsWith('.fontFamily') && !value.split(',').every(f => /^(?:"[^"]+"|'[^']+'|[\p{L}\p{N}-]+(?:\s+[\p{L}\p{N}-]+)*)$/u.test(f.trim()))) {
    fail('请输入以逗号分隔的字体名称，带特殊符号的名称请使用引号。')
  }
}

function validateOverrides(tree: Record<string, unknown>, path: string[], base: unknown, leaves: string[]) {
  for (const [key, child] of Object.entries(tree)) {
    const parts = [...path, key]
    const name = parts.join('.')
    const fail = (message: string): never => { throw new InputError('overrides.' + name, message) }
    if (!tokenName.test(key) || unsafeKeys.has(key)) fail('Token 名称仅支持字母、数字、下划线和短横线。')
    if (path.length === 1 && ['primitive', 'semantic'].includes(path[0]) && (!isRecord(base) || !(key in base))) fail('请选择已定义的主题分组。')
    const original = isRecord(base) ? base[key] : undefined
    const reference = isRecord(child) && 'ref' in child
    const leaf = reference || typeof child === 'number' || typeof child === 'string'
    if (original !== undefined && leaf === (isRecord(original) && !('ref' in original))) fail('该字段必须保留官方 Token 的分组或叶子结构。')
    if (reference) {
      if (Object.keys(child).length !== 1 || typeof child.ref !== 'string' || !isTokenPath(child.ref)) fail('引用需要唯一的 ref 字段和完整的 Token 路径。')
    } else if (leaf) {
      checkValue(name, String(child))
    } else {
      if (!isRecord(child)) throw new InputError('overrides.' + name, '请输入颜色、数值、Token 引用或嵌套对象。')
      validateOverrides(child, parts, original, leaves)
    }
    if (leaf) leaves.push(name)
  }
}

const canonicalNames = new WeakMap<object, Map<string, string>>()
function collectNames(tree: object, prefix: string, result: Map<string, string>) {
  for (const [name, value] of Object.entries(tree)) {
    const path = prefix ? prefix + '.' + name : name
    if (isRecord(value) && !('ref' in value)) collectNames(value, path, result)
    else result.set(createThemeVariableName(path), path)
  }
}

function atPath(value: unknown, path: string): unknown {
  for (const key of path.split('.')) {
    if (!isRecord(value)) return undefined
    value = value[key]
  }
  return value
}

function checkReferenceDepth(start: string, overrides: object, official: object) {
  const visited = new Set<string>()
  let path = start
  while (true) {
    const token = atPath(overrides, path) ?? atPath(official, path)
    if (!isRecord(token) || typeof token.ref !== 'string') return
    // 短环交由编译器报告完整环路。这里约束来自不可信输入的单次解析成本。
    if (visited.has(path)) return
    if (visited.size >= 64) throw new InputError('overrides.' + start, 'Token 引用链超过 64 级，请缩短引用。')
    visited.add(path)
    path = token.ref
  }
}

/** 编辑与导入共用相同的值约束，引用解析后再次核对其实际值类型。 */
export function compileStudioDraft(draft: YokThemeDraft): YokCompiledTheme {
  const family = getThemeFamily(draft.family)
  const leaves: string[] = []
  validateOverrides(draft.overrides, [], family.modes[draft.mode], leaves)
  if (leaves.length) {
    const official = family.modes[draft.mode]
    let canonical = canonicalNames.get(official)
    if (!canonical) {
      canonical = new Map()
      collectNames(official, '', canonical)
      canonicalNames.set(official, canonical)
    }
    const added = new Map<string, string>()
    for (const path of leaves) {
      const variable = createThemeVariableName(path)
      const prior = canonical.get(variable) ?? added.get(variable)
      if (prior && prior !== path) throw new InputError('overrides.' + path, '变量名与 ' + prior + ' 重复，请使用原始路径。')
      added.set(variable, path)
      checkReferenceDepth(path, draft.overrides, official)
    }
  }
  const compiled = compileThemeDraft(draft, family)
  for (const path of leaves) checkValue(path, compiled.variables[createThemeVariableName(path)])
  return compiled
}

export function describeDraftError(error: unknown): DraftIssue {
  if (error instanceof InputError) return { path: error.path || '$', message: error.message }
  if (error instanceof YokThemeCompileError) return { path: 'overrides.' + error.path, message: error.message }
  return { path: '$', message: '无法解析主题，请检查 JSON 格式、版本和 Token 路径。' }
}

export function parseThemeDraft(input: unknown): DraftResult {
  try {
    if (typeof input === 'string' && new TextEncoder().encode(input).length > MAX_DRAFT_BYTES) throw new InputError('$', '草稿超过 128 KiB。')
    let source: unknown = typeof input === 'string' ? JSON.parse(input) : input
    checkInput(source)
    if (isRecord(source) && (!('schemaVersion' in source) || source.schemaVersion === 1) && ('color' in source || 'tokens' in source)) {
      const migrated = parseLegacy(source)
      if (!migrated.ok) return migrated
      source = migrated.draft
    }
    const result = schema.safeParse(source)
    if (!result.success) return { ok: false, issues: result.error.issues.flatMap(i => {
      const paths = i.code === 'unrecognized_keys' ? i.keys.map(k => [...i.path, k]) : [i.path]
      return paths.map(path => ({ path: path.join('.') || '$', message: '字段无效，请检查清单版本、允许的选项与数据结构。' }))
    }) }
    const draft = result.data as YokThemeDraft
    if (new TextEncoder().encode(JSON.stringify(draft)).length > MAX_DRAFT_BYTES) throw new InputError('$', '草稿超过 128 KiB。')
    compileStudioDraft(draft)
    return { ok: true, draft }
  } catch (error) {
    return { ok: false, issues: [describeDraftError(error)] }
  }
}
