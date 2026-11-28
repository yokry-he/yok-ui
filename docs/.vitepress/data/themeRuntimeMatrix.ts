import type { ComponentFamily } from './componentRegistry'

export const runtimeStates = [
  { id: 'default', label: '默认' }, { id: 'hover', label: '悬停' },
  { id: 'focus', label: '焦点' }, { id: 'pressed', label: '按下' },
  { id: 'selected', label: '选中' }, { id: 'disabled', label: '禁用' },
  { id: 'readonly', label: '只读' }, { id: 'error', label: '错误' },
  { id: 'loading', label: '加载' }
] as const

export type RuntimeState = typeof runtimeStates[number]['id']

export const runtimeCategories = [
  { id: 'basic', label: '基础' }, { id: 'form', label: '表单' },
  { id: 'feedback', label: '反馈' }, { id: 'overlay', label: '弹层与导航' },
  { id: 'data', label: '数据' }, { id: 'productivity', label: '效率工具' },
  { id: 'admin', label: '后台' }, { id: 'brand', label: '品牌' }, { id: 'theme', label: '主题' }
] as const satisfies ReadonlyArray<{ id: ComponentFamily; label: string }>

interface RuntimeExample {
  id: string
  name: string
  label: string
  category: ComponentFamily
  states: readonly RuntimeState[]
}

// 只注册组件真实支持的状态；例如输入校验用表单控件验证，只读用评分组件验证。
export const runtimeExamples = [
  { id: 'button', name: 'YButton', label: '按钮', category: 'basic', states: ['default','hover','focus','pressed','disabled','loading'] },
  { id: 'input', name: 'YInput', label: '输入框', category: 'form', states: ['default','focus','disabled','error'] },
  { id: 'select', name: 'YSelect', label: '选择器', category: 'form', states: ['default','focus','selected','disabled','error','loading'] },
  { id: 'rate', name: 'YRate', label: '评分', category: 'form', states: ['default','selected','readonly','disabled'] },
  { id: 'message', name: 'YMessage', label: '消息', category: 'feedback', states: ['default','error'] },
  { id: 'tooltip', name: 'YTooltip', label: '文字提示', category: 'feedback', states: ['default','hover','focus','disabled'] },
  { id: 'modal', name: 'YModal', label: '对话框', category: 'overlay', states: ['default','focus'] },
  { id: 'tabs', name: 'YTabs', label: '标签页', category: 'overlay', states: ['default','selected'] },
  { id: 'card', name: 'YCard', label: '卡片', category: 'data', states: ['default'] },
  { id: 'table', name: 'YTable', label: '表格', category: 'data', states: ['default','selected','loading'] },
  { id: 'code-block', name: 'YCodeBlock', label: '代码块', category: 'productivity', states: ['default'] },
  { id: 'metric-card', name: 'YMetricCard', label: '指标卡', category: 'admin', states: ['default'] },
  { id: 'profile-card', name: 'YProfileCard', label: '资料卡', category: 'brand', states: ['default'] },
  { id: 'theme-provider', name: 'YThemeProvider', label: '局部主题', category: 'theme', states: ['default'] }
] as const satisfies readonly RuntimeExample[]

export type RuntimeExampleEntry = typeof runtimeExamples[number]
export type RuntimeComponentId = RuntimeExampleEntry['id']

export function resolveRuntimeTarget(component: string, state?: string) {
  const example = runtimeExamples.find(item => item.id === component || item.name === component)
  if (!example) return
  const supported = (example.states as readonly RuntimeState[]).find(id => id === state)
  return { example, state: supported ?? 'default' as RuntimeState }
}
