import { defineAsyncComponent, type Component } from 'vue'

export type ThemeStudioPreviewId = 'home' | 'docs' | 'components' | 'states' | 'resources'
export type ThemeStudioPreviewContent = 'zh-CN' | 'en-US' | 'ja-JP' | 'long-text' | 'large-text'

export interface PreviewAuditTarget {
  component: string
  state?: string
  requestId?: string | number
}

export interface ThemeStudioPreviewProps {
  content?: ThemeStudioPreviewContent
  auditTarget?: PreviewAuditTarget | null
}

const devices = ['desktop', 'tablet', 'phone', 'custom'] as const

function preview(id: ThemeStudioPreviewId, label: string, load: () => Promise<{ default: Component }>) {
  return { id, label, devices, load, component: defineAsyncComponent(load) }
}

export const themeStudioPreviews = [
  preview('home', '主页', () => import('../components/theme-studio/previews/HomePreview.vue')),
  preview('docs', '文档', () => import('../components/theme-studio/previews/DocsPreview.vue')),
  preview('components', '组件矩阵', () => import('../components/theme-studio/previews/ComponentMatrixPreview.vue')),
  preview('states', '状态矩阵', () => import('../components/theme-studio/previews/StateMatrixPreview.vue')),
  preview('resources', '资源列表与编辑', () => import('../components/resource-editor/ResourceEditor.vue'))
] as const
