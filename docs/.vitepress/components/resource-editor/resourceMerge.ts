import { statusOptions, type Resource } from './resources'

export const editableFields = [
  { key: 'name', label: '资源名称' },
  { key: 'status', label: '资源状态' }
] as const

export type Field = typeof editableFields[number]['key']
export type Side = 'draft' | 'latest'
export type Decisions = Partial<Record<Field, { side: Side; draft: string; latest: string }>>

export function displayValue(field: Field, value: string) {
  return field === 'status' ? statusOptions.find(option => option.value === value)?.label ?? value : value
}

export function mergeField<T extends string>(original: T, draft: T, latest: T, decision?: Decisions[Field]) {
  if (draft === original || draft === latest) return { value: latest, needsChoice: false }
  if (latest === original) return { value: draft, needsChoice: false }

  // 选择仅对用户实际比较过的两个值有效。其他字段变化时仍可沿用该选择。
  const side = decision?.draft === draft && decision.latest === latest ? decision.side : undefined
  return { value: side === 'latest' ? latest : draft, needsChoice: true, side }
}
