import { afterEach, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useThemeStudio } from './useThemeStudio'

afterEach(() => vi.useRealTimers())

it('仅在最后一次修改后 80ms 发布草稿和编译结果，并保留最近成功预览', () => {
  vi.useFakeTimers()
  const scope = effectScope()
  const store = scope.run(() => useThemeStudio())!
  store.setSelection({ mode: 'dark' })
  vi.advanceTimersByTime(60)
  store.setSelection({ family: 'aurora' })
  vi.advanceTimersByTime(79)
  expect(store.previewDraft.value.mode).toBe('light')
  expect(store.pending.value).toBe(true)
  vi.advanceTimersByTime(1)
  expect(store.previewDraft.value).toMatchObject({ family: 'aurora', mode: 'dark' })
  const last = store.compiled.value
  store.setOverride('semantic.text.primary', 'not-a-color')
  vi.advanceTimersByTime(80)
  expect(store.pending.value).toBe(false)
  expect(store.issues.value[0]?.path).toContain('semantic.text.primary')
  expect(store.compiled.value).toBe(last)
  expect(store.previewDraft.value.overrides).toEqual({})
  expect(store.audit.value.canPackage).toBe(false)
  store.undo()
  vi.advanceTimersByTime(80)
  expect(store.issues.value).toEqual([])
  store.setSelection({ family: 'editorial' })
  scope.stop()
  vi.advanceTimersByTime(80)
  expect(store.compiled.value.family).toBe('aurora')
})

it('限制历史、取消重做分支、重置当前预设、移除空覆盖并原子导入', () => {
  vi.useFakeTimers()
  const store = useThemeStudio({ historyLimit: 2 })
  store.setSelection({ family: 'aurora' })
  store.setOverride('primitive.radius.md', '5px')
  store.setOverride('primitive.radius.md', '6px')
  store.undo()
  expect(store.draft.value.overrides.primitive?.radius?.md).toBe('5px')
  store.undo()
  expect(store.canUndo.value).toBe(false)
  store.redo()
  store.setOverride('primitive.radius.md', undefined)
  expect(store.draft.value.overrides).toEqual({})
  expect(store.canRedo.value).toBe(false)
  store.setSelection({ density: 'compact' })
  expect(store.isDirty.value).toBe(true)
  store.reset()
  expect(store.draft.value).toMatchObject({ family: 'aurora', density: 'family' })
  expect(store.isDirty.value).toBe(false)
  store.undo()
  const before = store.draft.value
  expect(store.importDraft('{}').ok).toBe(false)
  expect(store.draft.value).toBe(before)
})

it('导入结果、源对象和历史快照相互隔离', () => {
  vi.useFakeTimers()
  const store = useThemeStudio()
  const source = { ...store.draft.value, overrides: { docs: { width: '7px' } } }
  const parsed = store.importDraft(source)
  if (!parsed.ok) throw Error('导入失败')
  source.overrides.docs.width = '9px'
  if (parsed.draft.overrides.docs) parsed.draft.overrides.docs.width = '10px'
  expect(store.draft.value.overrides.docs?.width).toBe('7px')
})
