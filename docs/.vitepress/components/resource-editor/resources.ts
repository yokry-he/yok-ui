export const statusOptions = [
  { value: 'draft', label: '草稿' },
  { value: 'ready', label: '已就绪' },
  { value: 'archived', label: '已归档' }
] as const

export type ResourceStatus = typeof statusOptions[number]['value']
export type Resource = { id: string; name: string; status: ResourceStatus; revision?: number }

export const resources: ReadonlyArray<Resource> = [
  { id: 'DS-101', name: '品牌色板', status: 'ready' },
  { id: 'DS-102', name: '图标源文件', status: 'draft' },
  { id: 'DS-103', name: '排版规范', status: 'ready' },
  { id: 'DS-104', name: '插画素材', status: 'draft' },
  { id: 'DS-105', name: '旧版标识', status: 'archived' }
]
