import { describe, expect, it } from 'vitest'
import { compileThemeDefinition, YokThemeCompileError } from '../index'
import type { YokThemeDefinition } from './types'

function createDefinition(): YokThemeDefinition {
  return {
    primitive: {
      color: { green: { 500: '#14806b' } },
      typography: {},
      spacing: {},
      size: {},
      radius: {},
      shadow: {},
      border: {},
      motion: {},
      zIndex: {}
    },
    semantic: {
      page: {},
      surface: {},
      text: {
        primary: '#18302a',
        muted: '#60706a',
        inverse: { ref: 'semantic.text.primary' }
      },
      action: { primary: { hover: '#0f6e5c' } },
      status: {},
      border: {},
      focus: {},
      code: {},
      control: { minHeight: 40 }
    },
    components: {
      button: { primaryText: { ref: 'semantic.text.inverse' } }
    },
    docs: {
      codeBlock: { backgroundColor: 'oklch(98% 0.01 160)' }
    }
  }
}

function expectCompileError(
  action: () => unknown,
  expected: { code: string; path: string; message?: string; chain?: string[] }
) {
  try {
    action()
    throw new Error('预期主题编译失败，但编译成功')
  } catch (error) {
    expect(error).toBeInstanceOf(YokThemeCompileError)
    expect(error).toMatchObject({ code: expected.code, path: expected.path })
    if (expected.chain) {
      expect((error as YokThemeCompileError).chain).toEqual(expected.chain)
    }
    if (expected.message) {
      expect((error as YokThemeCompileError).message).toContain(expected.message)
    }
  }
}

describe('主题 V2 确定性编译器', () => {
  it('把 camelCase 路径编译为排序稳定、层级清楚的 CSS 变量', () => {
    const result = compileThemeDefinition(createDefinition())

    expect(Object.keys(result.variables)).toEqual([...Object.keys(result.variables)].sort())
    expect(result.variables['--yok-semantic-text-muted']).toBe('#60706a')
    expect(result.variables['--yok-semantic-action-primary-hover']).toBe('#0f6e5c')
    expect(result.variables['--yok-components-button-primary-text']).toBe('#18302a')
    expect(result.variables['--yok-docs-code-block-background-color']).toBe('oklch(98% 0.01 160)')
    expect(result.variables['--yok-semantic-control-min-height']).toBe('40')
  })

  it('解析跨层引用，并保留原始定义而不修改输入', () => {
    const definition = createDefinition()
    const snapshot = structuredClone(definition)
    const result = compileThemeDefinition(definition, {
      family: 'editorial',
      mode: 'dark',
      density: 'compact',
      font: 'reading-cn',
      motion: 'none'
    })

    expect(result).toMatchObject({
      schemaVersion: 2,
      family: 'editorial',
      mode: 'dark',
      density: 'compact',
      font: 'reading-cn',
      motion: 'none'
    })
    expect(result.variables['--yok-semantic-text-inverse']).toBe('#18302a')
    expect(result.definition).toEqual(snapshot)
    expect(result.definition).not.toBe(definition)
    expect(definition).toEqual(snapshot)
  })

  it('对相同定义重复产生完全一致的结果', () => {
    const definition = createDefinition()

    expect(compileThemeDefinition(definition)).toEqual(compileThemeDefinition(definition))
  })

  it('使用明确的代码点顺序排序数字和非 ASCII Token 键', () => {
    const definition = createDefinition()
    definition.docs = {
      scale: {
        2: '2px',
        10: '10px',
        alpha: '1px',
        中文: '3px',
        '😀': '4px'
      }
    }

    expect(Object.keys(compileThemeDefinition(definition).variables).filter((key) => key.includes('docs-scale')))
      .toEqual([
        '--yok-docs-scale-10',
        '--yok-docs-scale-2',
        '--yok-docs-scale-alpha',
        '--yok-docs-scale-中文',
        '--yok-docs-scale-😀'
      ])
  })

  it('报告缺失引用的来源路径', () => {
    const definition = createDefinition()
    definition.docs = {
      a: { ref: 'docs.b' },
      b: { ref: 'docs.missing' }
    }

    expectCompileError(() => compileThemeDefinition(definition), {
      code: 'MISSING_REFERENCE',
      path: 'docs.a',
      message: 'docs.a -> docs.b -> docs.missing',
      chain: ['docs.a', 'docs.b', 'docs.missing']
    })
  })

  it('报告包含完整链路的循环引用', () => {
    const definition = createDefinition()
    definition.docs = {
      a: { ref: 'docs.b' },
      b: { ref: 'docs.a' }
    }

    expectCompileError(() => compileThemeDefinition(definition), {
      code: 'CIRCULAR_REFERENCE',
      path: 'docs.a',
      message: 'docs.a -> docs.b -> docs.a',
      chain: ['docs.a', 'docs.b', 'docs.a']
    })
  })

  it.each([
    ['空字符串', '', 'EMPTY_TOKEN_VALUE'],
    ['非有限数字', Number.POSITIVE_INFINITY, 'NON_FINITE_NUMBER'],
    ['顶层分号', 'red; color: blue', 'UNSAFE_CSS_VALUE'],
    ['左花括号', 'red { color: blue', 'UNSAFE_CSS_VALUE'],
    ['右花括号', 'red } body', 'UNSAFE_CSS_VALUE'],
    ['style 结束标签', 'red</style><script>alert(1)</script>', 'UNSAFE_CSS_VALUE']
  ])('拒绝%s', (_label, value, code) => {
    const definition = createDefinition()
    definition.docs = { unsafeValue: value }

    expectCompileError(() => compileThemeDefinition(definition), {
      code,
      path: 'docs.unsafeValue'
    })
  })

  it.each([
    'calc(100% - var(--sidebar-width))',
    'oklch(65% 0.18 160 / 80%)',
    'linear-gradient(90deg, #fff 0%, rgb(0 0 0 / 20%) 100%)',
    'url("data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E")',
    '"正文；带标点"'
  ])('接受合法 CSS 值：%s', (value) => {
    const definition = createDefinition()
    definition.docs = { safeValue: value }

    expect(compileThemeDefinition(definition).variables['--yok-docs-safe-value']).toBe(value)
  })
})
