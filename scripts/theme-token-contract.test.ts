import { execFile } from 'node:child_process'
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import {
  analyzeContractEntries,
  collectContractEntries,
  scanWorkspace
} from './theme-token-contract.mjs'

const execFileAsync = promisify(execFile)
const scriptPath = resolve('scripts/theme-token-contract.mjs')

async function writeFixture(path: string, source: string) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, source)
}

describe('主题 Token 源码契约', () => {
  const baseline = {
    version: 3,
    allowedVariables: {
      canonical: ['--yok-color-primary'],
      legacy: [],
      explicit: []
    },
    rawColors: [
      { kind: 'raw-color', value: '#ffffff', file: 'button.css', line: 1, column: 50 }
    ]
  }

  it('兼容旧版基线并报告带位置的未知项', () => {
    const result = analyzeContractEntries(
      collectContractEntries('a { color: var(--yok-color-primary); background: #fffFFF; }', 'button.css'),
      baseline
    )
    expect(result).toEqual({ unknownVariables: [], unknownRawColors: [] })

    const unknown = analyzeContractEntries(
      collectContractEntries('a { color: var(--yok-new-token); background: #12ab34; }', 'button.css'),
      baseline
    )
    expect(unknown.unknownVariables[0]).toMatchObject({ kind: 'variable', value: '--yok-new-token', file: 'button.css' })
    expect(unknown.unknownRawColors[0]).toMatchObject({ kind: 'raw-color', value: '#12ab34', line: 1 })
  })

  it('新版基线按文件和出现次数约束原始颜色，不能在新位置复用旧颜色绕过检查', () => {
    const current = [
      ...collectContractEntries('.a { color: red; } .b { color: red; }', 'new.css'),
      ...collectContractEntries('.legacy { color: red; }', 'legacy.css')
    ]
    const result = analyzeContractEntries(current, {
      version: 3,
      allowedVariables: { canonical: [], legacy: [], explicit: [] },
      rawColors: [
        { kind: 'raw-color', value: 'red', file: 'legacy.css', line: 1, column: 18 }
      ]
    })

    expect(result.unknownRawColors).toHaveLength(2)
    expect(result.unknownRawColors.every((entry) => entry.file === 'new.css')).toBe(true)
  })

  it('原始颜色删除旧位置后在同文件新位置添加同色仍失败', () => {
    const current = collectContractEntries('\n\n.moved { color: red; }', './styles\\legacy.css')
    const result = analyzeContractEntries(current, {
      version: 3,
      allowedVariables: { canonical: [], legacy: [], explicit: [] },
      rawColors: [
        { kind: 'raw-color', value: 'RED', file: 'styles/legacy.css', line: 1, column: 18 }
      ]
    })

    expect(result.unknownRawColors).toEqual([
      expect.objectContaining({ value: 'red', file: 'styles/legacy.css', line: 3 })
    ])
  })

  it('合法变量可新增任意使用次数，未知变量始终失败', () => {
    const entries = collectContractEntries(`
      .a { color: var(--yok-semantic-text-primary); }
      .b { color: var(--yok-semantic-text-primary); border-color: var(--yok-unknown); }
    `, 'more-usage.css')
    const result = analyzeContractEntries(entries, {
      version: 3,
      allowedVariables: {
        canonical: ['--yok-semantic-text-primary'],
        legacy: [],
        explicit: []
      },
      rawColors: []
    })

    expect(result.unknownVariables).toEqual([
      expect.objectContaining({ value: '--yok-unknown' })
    ])
  })

  it('识别现代 CSS 颜色、命名色和 var fallback，并忽略注释与字符串', () => {
    const entries = collectContractEntries(`
      /* color: red; background: #bad; */
      .demo {
        color: rgb(1 2 3 / 50%);
        border-color: hsl(20 30% 40%);
        outline-color: hwb(20 10% 20%);
        background: linear-gradient(90deg, oklch(62% .2 30), color(display-p3 1 0 0));
        box-shadow: 0 0 0 1px var(--yok-border, rebeccapurple);
        content: "red #fff rgb(1, 2, 3)";
      }
      .red, blue:hover { --demo-color: hotpink; color: transparent; }
    `, 'modern.css')

    expect(entries.filter((entry) => entry.kind === 'raw-color').map((entry) => entry.value)).toEqual([
      'rgb(1 2 3 / 50%)',
      'hsl(20 30% 40%)',
      'hwb(20 10% 20%)',
      'oklch(62% .2 30)',
      'color(display-p3 1 0 0)',
      'hotpink',
      'transparent'
    ])
    expect(entries).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'variable', value: '--yok-border' }),
      expect.objectContaining({ kind: 'raw-color-fallback', value: 'rebeccapurple' })
    ]))
  })

  it('命名色只识别完整声明值和 fallback，不匹配自定义属性名、标识符或函数名片段', () => {
    const entries = collectContractEntries(`
      .red-button {
        --brand-red: var(--brand-red);
        --blue-state: brand-red;
        color: red;
        border-color: var(--border-color, red);
        background: linear-red-gradient(var(--brand-red));
      }
    `, 'named-colors.css')

    expect(entries.filter((entry) => entry.kind === 'raw-color').map((entry) => entry.value)).toEqual(['red'])
    expect(entries.filter((entry) => entry.kind === 'raw-color-fallback').map((entry) => entry.value)).toEqual(['red'])
  })

  it('命名色遵循普通属性语义，同时对所有自定义属性采取安全优先策略', () => {
    const entries = collectContractEntries(`
      .demo {
        animation-name: red;
        font-family: blue;
        --status-name: green;
        color: red;
        background: linear-gradient(white, black);
        fill: blue;
        stroke: var(--stroke, green);
        box-shadow: 0 0 2px purple;
      }
    `, 'semantic-colors.css')

    expect(entries.filter((entry) => entry.kind === 'raw-color').map((entry) => entry.value)).toEqual([
      'green', 'red', 'white', 'black', 'blue', 'purple'
    ])
    expect(entries.filter((entry) => entry.kind === 'raw-color-fallback').map((entry) => entry.value)).toEqual(['green'])
  })

  it('var fallback 的命名色继承外层声明属性语义', () => {
    const entries = collectContractEntries(`
      .demo {
        animation-name: var(--animation-name, red);
        font-family: var(--font-family, blue);
        color: var(--text-color, red);
        border-color: var(--border-color, blue);
      }
    `, 'fallback-semantics.css')

    expect(entries.filter((entry) => entry.kind === 'raw-color-fallback').map((entry) => entry.value)).toEqual([
      'red', 'blue'
    ])
  })

  it('所有自定义属性声明值中的原始颜色都受契约管控', () => {
    const entries = collectContractEntries(`
      .demo {
        --brand-color: red;
        --animation-name: #ff0000;
        --modern-color: oklch(60% .2 20);
        --safe-reference: var(--yok-semantic-text-primary);
        --fallback-color: var(--custom-color, blue);
      }
    `, 'custom-properties.css')

    expect(entries.filter((entry) => entry.kind === 'raw-color').map((entry) => entry.value)).toEqual([
      'red', '#ff0000', 'oklch(60% .2 20)'
    ])
    expect(entries.filter((entry) => entry.kind === 'raw-color-fallback').map((entry) => entry.value)).toEqual(['blue'])
    expect(entries.filter((entry) => entry.kind === 'variable').map((entry) => entry.value)).toEqual([
      '--yok-semantic-text-primary'
    ])
  })

  it('递归扫描 src 下的 Vue style 与 CSS，忽略模板、脚本和其他扩展名', async () => {
    const root = await mkdtemp(join(tmpdir(), 'yok-theme-contract-'))
    await writeFixture(join(root, 'packages/core/src/a.css'), '.a { color: rgb(1 2 3); }')
    await writeFixture(join(root, 'packages/core/src/nested/B.vue'), '<template><div style="color:red" /></template><style>.b { color: oklab(50% 0 0); }</style>')
    await writeFixture(join(root, 'packages/core/src/ignored.ts'), 'const color = "hsl(1 2% 3%)"')
    await writeFixture(join(root, 'packages/core/test.css'), '.outside { color: blue; }')

    const entries = await scanWorkspace({ root })
    expect(entries.map((entry) => entry.value)).toEqual(expect.arrayContaining(['rgb(1 2 3)', 'oklab(50% 0 0)']))
    expect(entries.map((entry) => entry.value)).not.toContain('red')
    expect(entries.map((entry) => entry.value)).not.toContain('blue')
    expect(entries.find((entry) => entry.value === 'oklab(50% 0 0)')).toMatchObject({ line: 1, column: 66 })
  })

  it('CLI 可以写入新版基线，并以退出码区分通过与失败', async () => {
    const root = await mkdtemp(join(tmpdir(), 'yok-theme-contract-cli-'))
    const baselinePath = join(root, 'config/theme/baseline.json')
    const cssPath = join(root, 'packages/core/src/a.css')
    await writeFixture(cssPath, '.a { color: rgb(1 2 3); }')

    await execFileAsync(process.execPath, [scriptPath, '--root', root, '--baseline', baselinePath, '--write-baseline'])
    const written = JSON.parse(await readFile(baselinePath, 'utf8'))
    expect(written.version).toBe(3)
    expect(written.rawColors[0]).toMatchObject({ kind: 'raw-color', value: 'rgb(1 2 3)', file: 'packages/core/src/a.css' })

    await expect(execFileAsync(process.execPath, [scriptPath, '--root', root, '--baseline', baselinePath])).resolves.toMatchObject({ stderr: '' })
    await writeFile(cssPath, '.a { color: rgb(1 2 3); background: hotpink; }')
    await expect(execFileAsync(process.execPath, [scriptPath, '--root', root, '--baseline', baselinePath])).rejects.toMatchObject({ code: 1 })
  })

  it('更新基线时遇到未知变量直接失败且不写入', async () => {
    const root = await mkdtemp(join(tmpdir(), 'yok-theme-contract-unknown-var-'))
    const baselinePath = join(root, 'baseline.json')
    await writeFixture(join(root, 'packages/core/src/a.css'), '.a { color: var(--yok-unknown); }')
    await writeFile(baselinePath, JSON.stringify({
      version: 3,
      allowedVariables: { canonical: [], legacy: [], explicit: [] },
      rawColors: []
    }))

    await expect(execFileAsync(process.execPath, [scriptPath, '--root', root, '--baseline', baselinePath, '--write-baseline']))
      .rejects.toMatchObject({ code: 1 })
    const unchanged = JSON.parse(await readFile(baselinePath, 'utf8'))
    expect(unchanged.allowedVariables).toEqual({ canonical: [], legacy: [], explicit: [] })
  })
})
