import { getContrastRatio } from '../contrast'
import type { YokCompiledTheme } from './types'

export type YokThemeAuditSeverity = 'error' | 'warning' | 'suggestion'

export interface YokThemeAuditIssue {
  code: string
  severity: YokThemeAuditSeverity
  tokenPath: string
  component: string
  state: string
  message: string
  suggestion: string
}

export type YokThemeStatusNonColorCue = 'icon' | 'text' | 'shape'

export interface YokThemeAuditContext {
  evidence?: {
    /** 组件状态除颜色外实际提供的可感知线索；主题 Token 本身无法证明这些实现。 */
    statusNonColorCues?: readonly YokThemeStatusNonColorCue[]
  }
}

const requiredTokens: Readonly<Record<string, string>> = Object.freeze({
  'semantic.page.background': '--yok-semantic-page-background',
  'semantic.surface.default': '--yok-semantic-surface-default',
  'semantic.surface.raised': '--yok-semantic-surface-raised',
  'semantic.text.primary': '--yok-semantic-text-primary',
  'semantic.text.muted': '--yok-semantic-text-muted',
  'semantic.action.primary.default': '--yok-semantic-action-primary-default',
  'semantic.action.primary.text': '--yok-semantic-action-primary-text',
  'semantic.focus.ringColor': '--yok-semantic-focus-ring-color',
  'semantic.focus.ringWidth': '--yok-semantic-focus-ring-width'
})

function issue(
  code: string,
  severity: YokThemeAuditSeverity,
  tokenPath: string,
  component: string,
  state: string,
  message: string,
  suggestion: string
): YokThemeAuditIssue {
  return { code, severity, tokenPath, component, state, message, suggestion }
}

function checkContrast(
  issues: YokThemeAuditIssue[],
  variables: Readonly<Record<string, string>>,
  options: {
    code: string
    foreground: string
    background: string
    minimum: number
    tokenPath: string
    component: string
    state: string
    severity: YokThemeAuditSeverity
  }
): void {
  const foreground = variables[options.foreground]
  const background = variables[options.background]
  if (!foreground || !background) return

  try {
    const ratio = getContrastRatio(foreground, background)
    if (ratio < options.minimum) {
      issues.push(issue(
        options.code,
        options.severity,
        options.tokenPath,
        options.component,
        options.state,
        `当前对比度 ${ratio.toFixed(2)}:1，低于要求的 ${options.minimum}:1。`,
        '调整前景色或背景色，并重新运行主题审计。'
      ))
    }
  } catch {
    issues.push(issue(
      'UNSUPPORTED_CONTRAST_COLOR', options.severity, options.tokenPath, options.component, options.state,
      '当前颜色格式暂时无法进行自动对比度计算。', '审计阶段优先使用六位十六进制颜色，或补充对应颜色解析器。'
    ))
  }
}

export function auditCompiledTheme(theme: YokCompiledTheme, context: YokThemeAuditContext = {}): YokThemeAuditIssue[] {
  const issues: YokThemeAuditIssue[] = []
  const variables = theme.variables

  for (const [tokenPath, variable] of Object.entries(requiredTokens)) {
    if (!(variable in variables)) {
      issues.push(issue(
        'MISSING_TOKEN', 'error', tokenPath, '全局', 'default',
        `缺少必需 Token ${tokenPath}。`, '在主题模式或用户覆盖中补充该 Token。'
      ))
    }
  }

  checkContrast(issues, variables, {
    code: 'TEXT_CONTRAST', foreground: '--yok-semantic-text-primary', background: '--yok-semantic-page-background',
    minimum: 4.5, tokenPath: 'semantic.text.primary', component: '正文', state: 'default', severity: 'error'
  })
  checkContrast(issues, variables, {
    code: 'MUTED_TEXT_CONTRAST', foreground: '--yok-semantic-text-muted', background: '--yok-semantic-page-background',
    minimum: 3, tokenPath: 'semantic.text.muted', component: '辅助文字', state: 'default', severity: 'warning'
  })
  checkContrast(issues, variables, {
    code: 'PRIMARY_ACTION_CONTRAST', foreground: '--yok-semantic-action-primary-text',
    background: '--yok-semantic-action-primary-default', minimum: 4.5, tokenPath: 'semantic.action.primary.text',
    component: '主按钮', state: 'default', severity: 'error'
  })

  const ringWidthValue = variables['--yok-semantic-focus-ring-width'] ?? ''
  const ringWidthMatch = /^([0-9]+(?:\.[0-9]+)?)px$/i.exec(ringWidthValue.trim())
  if (!ringWidthMatch) {
    issues.push(issue(
      'FOCUS_RING_WIDTH_FORMAT', 'error', 'semantic.focus.ringWidth', '全局', 'focus-visible',
      `焦点环宽度“${ringWidthValue || '空值'}”无法用静态 px 规则可靠验证。`,
      '使用明确的 px 值，并设为至少 2px；不要使用 calc、关键字或相对单位。'
    ))
  } else if (Number(ringWidthMatch[1]) < 2) {
    issues.push(issue(
      'FOCUS_RING_WIDTH', 'error', 'semantic.focus.ringWidth', '全局', 'focus-visible',
      `焦点环仅 ${ringWidthMatch[1]}px，键盘用户难以识别。`, '将焦点环宽度设为至少 2px，高对比模式建议 3px。'
    ))
  }

  checkContrast(issues, variables, {
    code: 'FOCUS_RING_PAGE_CONTRAST', foreground: '--yok-semantic-focus-ring-color',
    background: '--yok-semantic-page-background', minimum: 3, tokenPath: 'semantic.focus.ringColor',
    component: '全局', state: 'focus-visible', severity: 'error'
  })
  checkContrast(issues, variables, {
    code: 'FOCUS_RING_SURFACE_CONTRAST', foreground: '--yok-semantic-focus-ring-color',
    background: '--yok-semantic-surface-default', minimum: 3, tokenPath: 'semantic.focus.ringColor',
    component: '全局', state: 'focus-visible', severity: 'error'
  })

  if (variables['--yok-semantic-surface-default'] === variables['--yok-semantic-surface-raised']) {
    issues.push(issue(
      'SURFACE_HIERARCHY', 'warning', 'semantic.surface.raised', '浮层与卡片', 'raised',
      '基础表面与抬升表面完全相同，层级只能依赖阴影。', '为抬升表面提供可辨识的颜色或边框层级。'
    ))
  }

  const missingStatus = ['success', 'warning', 'danger', 'info'].filter(
    (status) => !variables[`--yok-semantic-status-${status}`]
  )
  if (missingStatus.length > 0) {
    issues.push(issue(
      'MISSING_STATUS_TOKEN', 'error', 'semantic.status', '状态反馈', 'all',
      `缺少状态 Token：${missingStatus.join('、')}。`, '补全 success、warning、danger 和 info 状态 Token。'
    ))
  }

  const validStatusCues = new Set<YokThemeStatusNonColorCue>(['icon', 'text', 'shape'])
  const hasValidStatusCue = context.evidence?.statusNonColorCues?.some(
    (cue) => validStatusCues.has(cue)
  ) ?? false
  if (!hasValidStatusCue) {
    issues.push(issue(
      'STATUS_NON_COLOR_CUE', 'suggestion', 'semantic.status', '状态反馈', 'all',
      '主题 Token 无法证明组件提供了颜色以外的状态线索。',
      '在组件审计上下文中登记实际使用的图标、文案或形状证据。'
    ))
  }

  return issues
}
