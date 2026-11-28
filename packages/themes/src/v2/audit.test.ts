import { describe, expect, it } from 'vitest'
import { auditCompiledTheme, compileThemeDraft, createDefaultThemeDraft, verdantFamily } from '../index'
import type { YokCompiledTheme, YokThemeAuditContext } from '../index'

function validTheme(): YokCompiledTheme {
  return compileThemeDraft(createDefaultThemeDraft(), verdantFamily)
}

describe('主题 V2 质量审计', () => {
  it('输出包含定位上下文和修复建议的分级问题', () => {
    const theme = validTheme()
    theme.variables['--yok-semantic-text-primary'] = '#777777'
    theme.variables['--yok-semantic-page-background'] = '#777777'
    theme.variables['--yok-semantic-focus-ring-width'] = '1px'

    const issues = auditCompiledTheme(theme)

    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'TEXT_CONTRAST', severity: 'error', tokenPath: 'semantic.text.primary' }),
      expect.objectContaining({ code: 'FOCUS_RING_WIDTH', severity: 'error', component: '全局', state: 'focus-visible' })
    ]))
    expect(issues.every((issue) => issue.message && issue.suggestion)).toBe(true)
  })

  it('审计弱化文字、主按钮和深色表面层级', () => {
    const theme = validTheme()
    theme.variables['--yok-semantic-text-muted'] = '#eeeeee'
    theme.variables['--yok-semantic-surface-default'] = '#ffffff'
    theme.variables['--yok-semantic-surface-raised'] = '#ffffff'
    theme.variables['--yok-semantic-action-primary-default'] = '#ffffff'
    theme.variables['--yok-semantic-action-primary-text'] = '#ffffff'

    expect(auditCompiledTheme(theme).map((issue) => issue.code)).toEqual(expect.arrayContaining([
      'MUTED_TEXT_CONTRAST', 'PRIMARY_ACTION_CONTRAST', 'SURFACE_HIERARCHY'
    ]))
  })

  it('分别报告状态 Token 缺失与非颜色提示证据不足', () => {
    const theme = validTheme()
    delete theme.variables['--yok-semantic-status-warning']
    delete theme.variables['--yok-semantic-focus-ring-color']

    const issues = auditCompiledTheme(theme)
    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'MISSING_TOKEN', severity: 'error', tokenPath: 'semantic.focus.ringColor' }),
      expect.objectContaining({ code: 'MISSING_STATUS_TOKEN', severity: 'error', component: '状态反馈' }),
      expect.objectContaining({ code: 'STATUS_NON_COLOR_CUE', severity: 'suggestion', component: '状态反馈' })
    ]))
  })

  it('提供图标、文案或形状证据时不再提示状态仅依赖颜色', () => {
    const context: YokThemeAuditContext = {
      evidence: { statusNonColorCues: ['icon', 'text'] }
    }
    expect(auditCompiledTheme(validTheme(), context).map((item) => item.code)).not.toContain('STATUS_NON_COLOR_CUE')
  })

  it.each(['calc(1px + 1px)', 'thin', '2rem', 'invalid'])(
    '拒绝无法可靠验证的焦点环宽度 %s',
    (width) => {
      const theme = validTheme()
      theme.variables['--yok-semantic-focus-ring-width'] = width
      expect(auditCompiledTheme(theme)).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: 'FOCUS_RING_WIDTH_FORMAT', severity: 'error' })
      ]))
    }
  )

  it('检查焦点环相对页面和表面的可见对比度', () => {
    const theme = validTheme()
    theme.variables['--yok-semantic-focus-ring-color'] = '#ffffff'
    theme.variables['--yok-semantic-page-background'] = '#ffffff'
    theme.variables['--yok-semantic-surface-default'] = '#ffffff'

    const issues = auditCompiledTheme(theme)
    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'FOCUS_RING_PAGE_CONTRAST', severity: 'error' }),
      expect.objectContaining({ code: 'FOCUS_RING_SURFACE_CONTRAST', severity: 'error' })
    ]))
  })

  it('颜色无法解析时沿用调用方定义的严重级别', () => {
    const theme = validTheme()
    theme.variables['--yok-semantic-text-muted'] = 'oklch(60% 0.1 120)'
    theme.variables['--yok-semantic-focus-ring-color'] = 'oklch(60% 0.1 120)'

    const issues = auditCompiledTheme(theme)
    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: 'UNSUPPORTED_CONTRAST_COLOR',
        severity: 'warning',
        tokenPath: 'semantic.text.muted'
      }),
      expect.objectContaining({
        code: 'UNSUPPORTED_CONTRAST_COLOR',
        severity: 'error',
        tokenPath: 'semantic.focus.ringColor'
      })
    ]))
  })

  it('运行时忽略未知的非颜色提示证据', () => {
    const unsafeContext = {
      evidence: { statusNonColorCues: ['animation', 'tooltip'] }
    } as unknown as YokThemeAuditContext

    expect(auditCompiledTheme(validTheme(), unsafeContext)).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'STATUS_NON_COLOR_CUE', severity: 'suggestion' })
    ]))
  })
})
