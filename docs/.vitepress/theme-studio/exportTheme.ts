import { createDefaultThemeDraft, createLegacyVariableAliases, type YokCompiledTheme, type YokThemeDraft } from '@yok-ui/themes'
import { auditInvalidDraft, auditThemeDraft, type StudioAuditIssue } from './auditThemeDraft'
import { createPackageArchive } from './packageArchive'
import { compileStudioDraft, MAX_DRAFT_BYTES, parseThemeDraft, stableJson } from './themeDraftSchema'

export type ExportFormat = 'css' | 'typescript' | 'json' | 'provider' | 'diff'

function css(theme: YokCompiledTheme) {
  const variables = {
    ...theme.variables, ...createLegacyVariableAliases(),
    '--yok-font-family': 'var(--yok-primitive-typography-font-family)',
    '--yok-zIndex-popover': 'var(--yok-primitive-z-index-floating)',
    '--yok-z-index-popover': 'var(--yok-primitive-z-index-floating)'
  }
  const lines = Object.entries(variables).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([name, value]) => '  ' + name + ': ' + value + ';')
  return [':root, .yok-custom-theme {', ...lines, '}', ''].join('\n')
}

function literal(value: unknown) {
  // Vue SFC 会先按 HTML 结束标签切分，即使字符串仅用于普通元数据，也要转义。
  return stableJson(value, 2).replace(/</g, '\\u003c')
}

function typescript(draft: YokThemeDraft) {
  return "import type { YokThemeDraft } from '@yok-ui/themes'\n\nexport const theme = " + literal(draft) + ' satisfies YokThemeDraft\n\nexport default theme\n'
}

function provider(draft: YokThemeDraft) {
  const props = {
    themeFamily: draft.family, themeMode: draft.mode, themeMotion: draft.motion,
    themeFont: draft.font, themeDensity: draft.density,
    themeOverrides: draft.overrides
  }
  return [
    '<script setup lang="ts">', "import { YConfigProvider } from '@yok-ui/core'",
    'const config = ' + literal(props) + ' as const', '</script>', '', '<template>',
    '  <YConfigProvider v-bind="config">', '    <slot />', '  </YConfigProvider>', '</template>', ''
  ].join('\n')
}

export function exportTheme(draft: YokThemeDraft, format: ExportFormat): string {
  if (format === 'json') {
    const pretty = stableJson(draft, 2) + '\n'
    return new TextEncoder().encode(pretty).length <= MAX_DRAFT_BYTES ? pretty : stableJson(draft)
  }
  const parsed = parseThemeDraft(draft)
  if (!parsed.ok) throw new Error(parsed.issues.map(i => i.path + ' · ' + i.message).join('\n'))
  if (format === 'css') return css(compileStudioDraft(parsed.draft))
  if (format === 'typescript') return typescript(parsed.draft)
  if (format === 'provider') return provider(parsed.draft)
  const defaults = { ...createDefaultThemeDraft(), family: draft.family, mode: draft.mode }
  const patch = Object.fromEntries(Object.entries(parsed.draft).filter(([key, value]) => stableJson(value) !== stableJson(defaults[key as keyof YokThemeDraft])))
  return stableJson({ family: draft.family, mode: draft.mode, patch }, 2) + '\n'
}

type PackageResult = { ok: false; issues: StudioAuditIssue[] } | { ok: true; filename: string; files: Record<string, string>; blob: Blob }

export async function buildThemePackage(draft: YokThemeDraft): Promise<PackageResult> {
  const parsed = parseThemeDraft(draft)
  if (!parsed.ok) return { ok: false, issues: auditInvalidDraft(parsed.issues).issues }
  const compiled = compileStudioDraft(parsed.draft)
  const audit = auditThemeDraft(parsed.draft, compiled)
  if (!audit.canPackage) return { ok: false, issues: audit.issues }
  const name = 'yok-theme-' + draft.family + '-' + draft.mode
  const filename = name + '-1.0.0.tgz'
  const manifest = {
    name, version: '1.0.0', type: 'module', types: './index.d.ts', sideEffects: ['*.css'],
    exports: { '.': { types: './index.d.ts', import: './index.js' }, './index.css': './index.css', './theme.json': './theme.json' }
  }
  // 类型声明展开为字面量类型，安装方无需引入工作台或主题编译器。
  const data = literal(parsed.draft)
  const files: Record<string, string> = {
    'README.md': [
      '# Yok UI 自定义主题', '', '家族 ' + draft.family + '，模式 ' + draft.mode + '。', '',
      '安装本地主题包后，在应用样式入口导入 CSS。', '',
      '```sh', 'npm install ./' + filename, '```', '',
      '```ts', "import '" + name + "/index.css'", "import theme from '" + name + "'", '```', '',
      'theme 是可编辑的 V2 主题配置。theme.json 可重新导入工作台。', ''
    ].join('\n'),
    'index.css': css(compiled),
    'index.d.ts': 'export declare const theme: ' + data + '\nexport default theme\n',
    'index.js': 'export const theme = ' + data + '\nexport default theme\n',
    'index.ts': 'export const theme = ' + data + ' as const\nexport default theme\n',
    'package.json': stableJson(manifest, 2) + '\n', 'theme.json': exportTheme(parsed.draft, 'json')
  }
  const blob = await createPackageArchive(files)
  return { ok: true, filename, files, blob }
}
