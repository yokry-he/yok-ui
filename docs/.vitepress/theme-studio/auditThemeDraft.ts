import { auditCompiledTheme, type YokCompiledTheme, type YokThemeAuditSeverity, type YokThemeDraft } from '@yok-ui/themes'
import type { DraftIssue } from './themeDraftSchema'
import type { ThemeStudioPreviewId } from './previewRegistry'

export interface StudioAuditIssue {
  code: string
  severity: YokThemeAuditSeverity
  message: string
  suggestion: string
  tokenPath: string
  previewId: ThemeStudioPreviewId
  componentId: string
  stateId: string
}
export interface StudioAudit { score: number; canPackage: boolean; issues: StudioAuditIssue[] }

const severityOrder = { error: 0, warning: 1, suggestion: 2 }
function summarize(issues: StudioAuditIssue[]): StudioAudit {
  const sorted = issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity] || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0))
  const deduction = { error: 20, warning: 5, suggestion: 1 }
  return {
    issues: sorted,
    score: Math.max(0, 100 - sorted.reduce((sum, issue) => sum + deduction[issue.severity], 0)),
    canPackage: !sorted.some(issue => issue.severity === 'error')
  }
}

export function auditInvalidDraft(errors: DraftIssue[]): StudioAudit {
  return summarize(errors.map(({ path, message }) => ({
    code: 'INVALID_DRAFT', severity: 'error', message, suggestion: '修正输入后，预览会自动更新。',
    tokenPath: path.replace(/^overrides\./, ''), previewId: 'components', componentId: 'select', stateId: 'default'
  })))
}

export function auditThemeDraft(draft: YokThemeDraft, compiled: YokCompiledTheme): StudioAudit {
  const issues: StudioAuditIssue[] = auditCompiledTheme(compiled).map(issue => {
    const focused = issue.state === 'focus-visible'
    const status = issue.tokenPath.startsWith('semantic.status')
    const document = issue.tokenPath.startsWith('semantic.text')
    return {
      ...issue, code: issue.code === 'FOCUS_RING_SURFACE_CONTRAST' ? 'SELECT_FOCUS_CONTRAST' : issue.code,
      previewId: document ? 'docs' : status ? 'states' : 'components',
      componentId: document ? 'text' : focused ? 'select' : status ? 'input' : issue.code === 'SURFACE_HIERARCHY' ? 'card' : 'button',
      stateId: focused ? 'focus' : status ? 'error' : 'default'
    }
  })
  const v = compiled.variables
  const add = (issue: StudioAuditIssue) => issues.push(issue)
  const touch = v['--yok-primitive-size-touch-target']
  if (!/^\d+(?:\.\d+)?px$/.test(touch) || parseFloat(touch) < 24) add({
    code: 'TOUCH_TARGET', severity: 'warning', tokenPath: 'primitive.size.touchTarget', previewId: 'components', componentId: 'button', stateId: 'default',
    message: '触控目标尺寸无法确认为至少 24px。', suggestion: '检查实际点击区域，适当增加触控尺寸或控件间距。'
  })
  const fonts = v['--yok-primitive-typography-font-family'] ?? ''
  if (!/(?:^|,)\s*(?:system-ui|sans-serif|serif|monospace)\s*(?:,|$)/i.test(fonts)) add({
    code: 'FONT_FALLBACK', severity: 'warning', tokenPath: 'primitive.typography.fontFamily', previewId: 'docs', componentId: 'text', stateId: 'default',
    message: '字体栈缺少通用回退字体。', suggestion: '在末尾加入通用字体，并在中文与日文场景中检查字形。'
  })
  for (const slot of ['brand', 'feedback']) {
    const value = v['--yok-primitive-motion-duration-' + slot] ?? ''
    const ms = parseFloat(value) * (value.endsWith('ms') ? 1 : 1000)
    if (ms > 500 || (draft.motion === 'none' && ms > 0)) add({
      code: 'MOTION_DURATION_' + slot.toUpperCase(), severity: 'warning', tokenPath: 'primitive.motion.duration.' + slot,
      previewId: 'states', componentId: 'button', stateId: 'loading', message: '当前动效时长较长或覆盖了关闭动效的选择。', suggestion: '缩短动效并检查减少动态效果模式。'
    })
  }
  for (const [key, path] of [['button', 'primaryShadow'], ['tooltip', 'background'], ['tooltip', 'text']]) {
    if (!compiled.definition.components?.[key]?.[path]) add({
      code: 'MISSING_COMPONENT_' + key + '_' + path, severity: 'warning', tokenPath: 'components.' + key + '.' + path,
      previewId: 'components', componentId: key, stateId: 'default', message: '缺少官方组件主题变量。', suggestion: '恢复当前预设的组件覆盖，或提供等效变量。'
    })
  }
  const legacy = Object.keys(draft.extensions?.legacy ?? {})
  if (legacy.length) add({
    code: 'LEGACY_EXTENSIONS', severity: 'warning', tokenPath: 'extensions.legacy', previewId: 'components', componentId: 'button', stateId: 'default',
    message: '迁移保留了 ' + legacy.length + ' 个旧主题分组。', suggestion: '核对扩展字段，将仍在消费的值映射到当前 Token。'
  })
  return summarize(issues)
}
