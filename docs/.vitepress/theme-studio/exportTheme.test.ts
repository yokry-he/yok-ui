import { gunzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { compileScript, parse } from '@vue/compiler-sfc'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { createDefaultThemeDraft } from '@yok-ui/themes'
import { buildThemePackage, exportTheme } from './exportTheme'
import { MAX_DRAFT_BYTES, parseThemeDraft } from './themeDraftSchema'

it('导出含 V1 兼容变量的 CSS、可导入清单和可复制配置，差异仅列出改动', () => {
  const draft = createDefaultThemeDraft()
  draft.overrides = { primitive: { radius: { md: '17px' } } }
  const css = exportTheme(draft, 'css')
  expect(css).toContain('--yok-radius-md: var(--yok-primitive-radius-md)')
  expect(css).toContain('--yok-primitive-radius-md: 17px')
  expect(JSON.parse(exportTheme(draft, 'json'))).toEqual(draft)
  expect(exportTheme(draft, 'typescript')).toContain('satisfies YokThemeDraft')
  expect(exportTheme(draft, 'provider')).toContain('YConfigProvider')
  expect(exportTheme(draft, 'diff')).toContain('17px')
  expect(exportTheme(draft, 'diff')).not.toContain('surface')
})

it('打包标准 npm tgz，拒绝有严重错误的草稿', async () => {
  const draft = createDefaultThemeDraft()
  const result = await buildThemePackage(draft)
  expect(result.ok).toBe(true)
  if (!result.ok) throw Error('正式包被阻止')
  const tar = gunzipSync(Buffer.from(await result.blob.arrayBuffer()))
  for (const file of ['index.css', 'index.js', 'index.ts', 'index.d.ts', 'theme.json', 'package.json', 'README.md']) {
    expect(tar.includes(Buffer.from('package/' + file + '\0'))).toBe(true)
  }
  expect(JSON.parse(result.files['package.json']).exports['.'].import).toBe('./index.js')
  draft.overrides = { semantic: { focus: { ringWidth: '0px' } } }
  const invalid = await buildThemePackage(draft)
  expect(invalid.ok).toBe(false)
  if (!invalid.ok) expect(invalid.issues.some(issue => issue.code === 'FOCUS_RING_WIDTH')).toBe(true)
})

it('在独立目录离线安装下载包并读取 ESM、CSS 和主题清单', async () => {
  const result = await buildThemePackage(createDefaultThemeDraft())
  if (!result.ok) throw Error('无法生成测试包')
  const dir = mkdtempSync(join(tmpdir(), 'yok-studio-install-'))
  try {
    writeFileSync(join(dir, 'package.json'), '{"private":true,"type":"module"}')
    writeFileSync(join(dir, result.filename), Buffer.from(await result.blob.arrayBuffer()))
    execFileSync('npm', ['install', '--loglevel=error', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', './' + result.filename], { cwd: dir })
    const name = JSON.parse(result.files['package.json']).name
    const src = [
      "import theme from '" + name + "'",
      "import {readFileSync} from 'node:fs'",
      "const css = readFileSync(new URL(import.meta.resolve('" + name + "/index.css')), 'utf8')",
      "const manifest = JSON.parse(readFileSync(new URL(import.meta.resolve('" + name + "/theme.json')), 'utf8'))",
      "if (!css.includes('--yok-color-primary:') || JSON.stringify(theme) !== JSON.stringify(manifest)) process.exit(1)"
    ].join('\n')
    execFileSync(process.execPath, ['--input-type=module', '-e', src], { cwd: dir })
    expect(readFileSync(join(dir, 'node_modules', name, 'index.d.ts'), 'utf8')).toContain('export default theme')
    writeFileSync(join(dir, 'usage.ts'), "import theme from '" + name + "'\nconst family: 'verdant' = theme.family\nvoid family")
    const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc')
    execFileSync(process.execPath, [tsc, '--strict', '--noEmit', '--module', 'nodenext', '--target', 'es2022', 'usage.ts'], { cwd: dir })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}, 30_000)

it('Provider 片段包含有效的 Vue SFC 和当前覆盖，官方密度保持家族原值', () => {
  const draft = createDefaultThemeDraft()
  draft.overrides = { primitive: { radius: { md: '15px' } } }
  const source = exportTheme(draft, 'provider')
  const { descriptor, errors } = parse(source)
  expect(errors).toEqual([])
  const script = compileScript(descriptor, { id: 'theme-provider', inlineTemplate: true })
  expect(script.content).toContain('15px')
  expect(script.content).toContain('"themeDensity": "family"')
  expect(script.content).toContain('"themeFont": "family"')
})

it('接近大小上限的清单导出后仍可无损导入', () => {
  const draft = createDefaultThemeDraft()
  draft.extensions = { legacy: { samples: Array(1000).fill('x'.repeat(124)) } }
  expect(parseThemeDraft(draft).ok).toBe(true)
  const json = exportTheme(draft, 'json')
  expect(new TextEncoder().encode(json).length).toBeLessThanOrEqual(MAX_DRAFT_BYTES)
  expect(parseThemeDraft(json)).toEqual({ ok: true, draft })
})
