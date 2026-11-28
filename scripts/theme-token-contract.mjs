import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_BASELINE_PATH = join(PROJECT_ROOT, 'scripts/theme-token-contract-baseline.json')
const SOURCE_EXTENSIONS = new Set(['.vue', '.css'])
const COLOR_FUNCTIONS = new Set(['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color'])
const NAMED_COLORS = new Set([
  'aliceblue', 'antiquewhite', 'aqua', 'aquamarine', 'azure', 'beige', 'bisque', 'black', 'blanchedalmond',
  'blue', 'blueviolet', 'brown', 'burlywood', 'cadetblue', 'chartreuse', 'chocolate', 'coral', 'cornflowerblue',
  'cornsilk', 'crimson', 'cyan', 'darkblue', 'darkcyan', 'darkgoldenrod', 'darkgray', 'darkgreen', 'darkgrey',
  'darkkhaki', 'darkmagenta', 'darkolivegreen', 'darkorange', 'darkorchid', 'darkred', 'darksalmon',
  'darkseagreen', 'darkslateblue', 'darkslategray', 'darkslategrey', 'darkturquoise', 'darkviolet', 'deeppink',
  'deepskyblue', 'dimgray', 'dimgrey', 'dodgerblue', 'firebrick', 'floralwhite', 'forestgreen', 'fuchsia',
  'gainsboro', 'ghostwhite', 'gold', 'goldenrod', 'gray', 'green', 'greenyellow', 'grey', 'honeydew', 'hotpink',
  'indianred', 'indigo', 'ivory', 'khaki', 'lavender', 'lavenderblush', 'lawngreen', 'lemonchiffon',
  'lightblue', 'lightcoral', 'lightcyan', 'lightgoldenrodyellow', 'lightgray', 'lightgreen', 'lightgrey',
  'lightpink', 'lightsalmon', 'lightseagreen', 'lightskyblue', 'lightslategray', 'lightslategrey', 'lightsteelblue',
  'lightyellow', 'lime', 'limegreen', 'linen', 'magenta', 'maroon', 'mediumaquamarine', 'mediumblue',
  'mediumorchid', 'mediumpurple', 'mediumseagreen', 'mediumslateblue', 'mediumspringgreen', 'mediumturquoise',
  'mediumvioletred', 'midnightblue', 'mintcream', 'mistyrose', 'moccasin', 'navajowhite', 'navy', 'oldlace',
  'olive', 'olivedrab', 'orange', 'orangered', 'orchid', 'palegoldenrod', 'palegreen', 'paleturquoise',
  'palevioletred', 'papayawhip', 'peachpuff', 'peru', 'pink', 'plum', 'powderblue', 'purple', 'rebeccapurple',
  'red', 'rosybrown', 'royalblue', 'saddlebrown', 'salmon', 'sandybrown', 'seagreen', 'seashell', 'sienna',
  'silver', 'skyblue', 'slateblue', 'slategray', 'slategrey', 'snow', 'springgreen', 'steelblue', 'tan',
  'teal', 'thistle', 'tomato', 'transparent', 'turquoise', 'violet', 'wheat', 'white', 'whitesmoke', 'yellow',
  'yellowgreen'
])

function parseArguments(args) {
  const valueAfter = (flag) => {
    const index = args.indexOf(flag)
    return index >= 0 ? args[index + 1] : undefined
  }
  return {
    root: resolve(valueAfter('--root') ?? PROJECT_ROOT),
    baselinePath: resolve(valueAfter('--baseline') ?? DEFAULT_BASELINE_PATH),
    writeBaseline: args.includes('--write-baseline')
  }
}

function maskCommentsAndStrings(source) {
  const chars = [...source]
  let quote = ''
  let inComment = false
  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index]
    const next = chars[index + 1]
    if (inComment) {
      if (char === '*' && next === '/') {
        chars[index] = chars[index + 1] = ' '
        index += 1
        inComment = false
      } else if (char !== '\n') chars[index] = ' '
      continue
    }
    if (quote) {
      if (char === '\\') {
        chars[index] = ' '
        if (chars[index + 1] !== '\n') chars[index + 1] = ' '
        index += 1
      } else if (char === quote) {
        chars[index] = ' '
        quote = ''
      } else if (char !== '\n') chars[index] = ' '
      continue
    }
    if (char === '/' && next === '*') {
      chars[index] = chars[index + 1] = ' '
      index += 1
      inComment = true
    } else if (char === '"' || char === "'") {
      chars[index] = ' '
      quote = char
    }
  }
  return chars.join('')
}

function positionAt(source, index) {
  const before = source.slice(0, index)
  const lines = before.split('\n')
  return { line: lines.length, column: lines.at(-1).length + 1 }
}

function findClosingParenthesis(source, openIndex) {
  let depth = 0
  for (let index = openIndex; index < source.length; index += 1) {
    if (source[index] === '(') depth += 1
    else if (source[index] === ')' && --depth === 0) return index
  }
  return -1
}

function createEntry(kind, value, file, source, index) {
  return { kind, value, file, ...positionAt(source, index) }
}

function findVarFallbackRanges(masked) {
  const ranges = []
  const pattern = /var\s*\(/gi
  for (const match of masked.matchAll(pattern)) {
    const open = match.index + match[0].lastIndexOf('(')
    const close = findClosingParenthesis(masked, open)
    if (close < 0) continue
    let depth = 0
    let comma = -1
    for (let index = open + 1; index < close; index += 1) {
      if (masked[index] === '(') depth += 1
      else if (masked[index] === ')') depth -= 1
      else if (masked[index] === ',' && depth === 0) { comma = index; break }
    }
    if (comma >= 0) ranges.push([comma + 1, close])
  }
  return ranges
}

function isInRanges(index, ranges) {
  return ranges.some(([start, end]) => index >= start && index < end)
}

function isInDeclarationValue(source, index) {
  const boundary = Math.max(source.lastIndexOf('{', index), source.lastIndexOf('}', index), source.lastIndexOf(';', index))
  const colon = source.lastIndexOf(':', index)
  return colon > boundary
}

function getDeclarationProperty(source, index) {
  const boundary = Math.max(source.lastIndexOf('{', index), source.lastIndexOf('}', index), source.lastIndexOf(';', index))
  const colon = source.lastIndexOf(':', index)
  if (colon <= boundary) return ''
  return source.slice(boundary + 1, colon).trim().toLowerCase()
}

function isColorProperty(property) {
  return property === 'color'
    || property === 'background'
    || property === 'background-color'
    || property === 'fill'
    || property === 'stroke'
    || property === 'box-shadow'
    || property === 'text-shadow'
    || property === 'caret-color'
    || property === 'accent-color'
    || property === 'scrollbar-color'
    || property === 'column-rule'
    || property === 'text-decoration'
    || property === 'text-decoration-color'
    || property === 'text-emphasis-color'
    || property === 'flood-color'
    || property === 'lighting-color'
    || property === 'stop-color'
    || property.startsWith('border')
    || property.startsWith('outline')
}

function isInsideColorFunction(source, index) {
  const prefix = source.slice(0, index)
  const matches = [...prefix.matchAll(/\b(?:linear-gradient|radial-gradient|conic-gradient|repeating-linear-gradient|repeating-radial-gradient|repeating-conic-gradient|color-mix)\s*\(/gi)]
  const latest = matches.at(-1)
  if (!latest) return false
  const open = latest.index + latest[0].lastIndexOf('(')
  const close = findClosingParenthesis(source, open)
  return close >= index
}

/** 扫描单段 CSS；保留文件、行、列，便于审查基线变更。 */
export function collectContractEntries(source, file = '<inline>') {
  const masked = maskCommentsAndStrings(source)
  const fallbackRanges = findVarFallbackRanges(masked)
  const entries = []

  for (const match of masked.matchAll(/var\(\s*(--yok-[a-zA-Z0-9_-]+)/g)) {
    entries.push(createEntry('variable', match[1], file, source, match.index))
  }
  for (const match of masked.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    if (!isInDeclarationValue(masked, match.index)) continue
    const kind = isInRanges(match.index, fallbackRanges) ? 'raw-color-fallback' : 'raw-color'
    entries.push(createEntry(kind, match[0].toLowerCase(), file, source, match.index))
  }
  for (const match of masked.matchAll(/\b([a-zA-Z][a-zA-Z0-9-]*)\s*\(/g)) {
    const name = match[1].toLowerCase()
    if (!COLOR_FUNCTIONS.has(name)) continue
    if (!isInDeclarationValue(masked, match.index)) continue
    const open = match.index + match[0].lastIndexOf('(')
    const close = findClosingParenthesis(masked, open)
    if (close < 0) continue
    const value = source.slice(match.index, close + 1).replace(/\s+/g, ' ').trim().toLowerCase()
    const kind = isInRanges(match.index, fallbackRanges) ? 'raw-color-fallback' : 'raw-color'
    entries.push(createEntry(kind, value, file, source, match.index))
  }
  for (const match of masked.matchAll(/\b[a-zA-Z]+\b/g)) {
    const value = match[0].toLowerCase()
    if (!NAMED_COLORS.has(value)) continue
    const previous = masked[match.index - 1] ?? ''
    const next = masked[match.index + match[0].length] ?? ''
    if (/[-_a-zA-Z0-9]/.test(previous) || /[-_a-zA-Z0-9]/.test(next)) continue
    if (!isInDeclarationValue(masked, match.index)) continue
    const inFallback = isInRanges(match.index, fallbackRanges)
    const property = getDeclarationProperty(masked, match.index)
    const isCustomProperty = property.startsWith('--')
    if (!isCustomProperty && !isColorProperty(property) && !isInsideColorFunction(masked, match.index)) continue
    const kind = inFallback ? 'raw-color-fallback' : 'raw-color'
    entries.push(createEntry(kind, value, file, source, match.index))
  }
  return entries.sort((left, right) => left.line - right.line || left.column - right.column || left.kind.localeCompare(right.kind))
}

function normalizeRelativeFile(file) {
  return file.replaceAll('\\', '/').replace(/^\.\//, '')
}

function normalizeEntry(entry) {
  return {
    ...entry,
    value: entry.kind === 'variable' ? entry.value : entry.value.toLowerCase(),
    file: normalizeRelativeFile(entry.file)
  }
}

function allowedVariableNames(baseline) {
  const groups = baseline.allowedVariables ?? {}
  return new Set([
    ...(groups.canonical ?? []),
    ...(groups.legacy ?? []),
    ...(groups.explicit ?? []),
    ...(baseline.variables ?? [])
  ])
}

async function resolveGeneratedVariableGroups(root, baseline) {
  const stored = baseline.allowedVariables ?? { canonical: [], legacy: [], explicit: [] }
  const modulePath = join(root, 'packages/themes/dist/index.js')
  try {
    const themes = await import(`${pathToFileURL(modulePath).href}?contract=${Date.now()}`)
    const canonical = new Set()
    for (const family of themes.themeFamilies) {
      for (const mode of Object.values(family.modes)) {
        for (const variable of Object.keys(themes.compileThemeDefinition(mode).variables)) canonical.add(variable)
      }
    }
    const legacy = Object.keys(themes.createLegacyVariableAliases())
    return {
      canonical: [...canonical].sort(),
      legacy: [...new Set(legacy)].sort(),
      explicit: [...new Set(stored.explicit ?? [])].sort()
    }
  } catch (error) {
    if (error?.code !== 'ERR_MODULE_NOT_FOUND') throw error
    return stored
  }
}

function rawColorEvidence(baseline) {
  if (Array.isArray(baseline.rawColors) && baseline.rawColors.every((entry) => typeof entry === 'object')) {
    return baseline.rawColors.map(normalizeEntry)
  }
  return (baseline.entries ?? []).filter((entry) => entry.kind !== 'variable').map(normalizeEntry)
}

function rawColorKey(entry) {
  return `${entry.kind}:${entry.value.toLowerCase()}:${normalizeRelativeFile(entry.file)}:${entry.line}:${entry.column}`
}

export function analyzeContractEntries(entries, baseline) {
  const allowedVariables = allowedVariableNames(baseline)
  const allowedRawColors = new Set(rawColorEvidence(baseline).map(rawColorKey))
  const normalizedEntries = entries.map(normalizeEntry)
  const unknown = normalizedEntries.filter((entry) => entry.kind === 'variable'
    ? !allowedVariables.has(entry.value)
    : !allowedRawColors.has(rawColorKey(entry)))
  const unique = (items) => [...new Map(items.map((entry) => [`${entry.kind}:${entry.value}:${entry.file}:${entry.line}:${entry.column}`, entry])).values()]
  return {
    unknownVariables: unique(unknown.filter((entry) => entry.kind === 'variable')),
    unknownRawColors: unique(unknown.filter((entry) => entry.kind !== 'variable'))
  }
}

async function collectSourceFiles(directory) {
  const files = []
  try {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) files.push(...await collectSourceFiles(path))
      else if (SOURCE_EXTENSIONS.has(extname(entry.name))) files.push(path)
    }
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  return files
}

function cssSegments(source, extension) {
  if (extension === '.css') return [{ source, offset: 0 }]
  const chars = [...source].map((char) => char === '\n' ? '\n' : ' ')
  for (const match of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    const contentStart = match.index + match[0].indexOf(match[1])
    for (let index = 0; index < match[1].length; index += 1) chars[contentStart + index] = match[1][index]
  }
  return [{ source: chars.join(''), offset: 0 }]
}

export async function scanWorkspace({ root = PROJECT_ROOT } = {}) {
  const sourceRoot = join(root, 'packages')
  const files = (await collectSourceFiles(sourceRoot))
    .filter((path) => path.split(sep).includes('src'))
    .sort()
  const entries = []
  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8')
    const file = relative(root, filePath).split(sep).join('/')
    for (const segment of cssSegments(source, extname(filePath))) {
      entries.push(...collectContractEntries(segment.source, file))
    }
  }
  return entries
}

function formatEntry(entry) {
  return `${entry.file}:${entry.line}:${entry.column} ${entry.kind} ${entry.value}`
}

export async function main(args = process.argv.slice(2)) {
  const options = parseArguments(args)
  const current = await scanWorkspace({ root: options.root })
  let previous = { version: 3, allowedVariables: { canonical: [], legacy: [], explicit: [] }, rawColors: [] }
  try {
    previous = JSON.parse(await readFile(options.baselinePath, 'utf8'))
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  const generatedGroups = await resolveGeneratedVariableGroups(options.root, previous)
  const runtimeBaseline = { ...previous, allowedVariables: generatedGroups }
  if (options.writeBaseline) {
    const migratedNames = [
      ...(previous.variables ?? []),
      ...(previous.entries ?? []).filter((entry) => entry.kind === 'variable').map((entry) => entry.value)
    ]
    const generatedNames = new Set([...generatedGroups.canonical, ...generatedGroups.legacy])
    const allowedVariables = {
      ...generatedGroups,
      explicit: [...new Set([
        ...generatedGroups.explicit,
        ...migratedNames.filter((name) => !generatedNames.has(name))
      ])].sort()
    }
    const variableResult = analyzeContractEntries(
      current.filter((entry) => entry.kind === 'variable'),
      { version: 3, allowedVariables, rawColors: [] }
    )
    if (variableResult.unknownVariables.length > 0) {
      console.error('拒绝更新主题基线：存在未知 CSS 变量。请先在 canonical、legacy 或 explicit 允许列表中完成审查登记。')
      for (const entry of variableResult.unknownVariables) console.error(formatEntry(entry))
      return 1
    }
    const baseline = {
      version: 3,
      allowedVariables,
      rawColors: current.filter((entry) => entry.kind !== 'variable').map(normalizeEntry)
    }
    await mkdir(dirname(options.baselinePath), { recursive: true })
    await writeFile(options.baselinePath, `${JSON.stringify(baseline, null, 2)}\n`)
    console.log(`主题 Token 契约基线已更新：${relative(options.root, options.baselinePath)}`)
    return 0
  }

  const result = analyzeContractEntries(current, runtimeBaseline)
  if (result.unknownVariables.length || result.unknownRawColors.length) {
    console.error('主题 Token 契约检查失败。请改用已登记 Token；确需新增时，经审查后运行 pnpm theme:baseline。')
    for (const entry of [...result.unknownVariables, ...result.unknownRawColors]) console.error(formatEntry(entry))
    return 1
  }
  const variableCount = current.filter((entry) => entry.kind === 'variable').length
  const colorCount = current.length - variableCount
  console.log(`主题 Token 契约检查通过：${variableCount} 处变量引用，${colorCount} 处遗留颜色证据。`)
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main()
}
