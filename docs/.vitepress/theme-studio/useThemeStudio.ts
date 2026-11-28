import { computed, getCurrentScope, onScopeDispose, shallowRef } from 'vue'
import { cloneThemeData, createDefaultThemeDraft, deepFreeze, type YokThemeDraft, type YokTokenValue } from '@yok-ui/themes'
import { auditInvalidDraft, auditThemeDraft } from './auditThemeDraft'
import { compileStudioDraft, describeDraftError, isTokenPath, parseThemeDraft, stableJson, type DraftIssue } from './themeDraftSchema'

type Selection = Pick<YokThemeDraft, 'family' | 'mode' | 'density' | 'font' | 'motion'>

function official(draft: YokThemeDraft): YokThemeDraft {
  return { ...createDefaultThemeDraft(), family: draft.family, mode: draft.mode }
}

function editPath(tree: Record<string, unknown>, parts: string[], value: YokTokenValue | undefined): Record<string, unknown> {
  const [key, ...rest] = parts
  const next = { ...tree }
  if (!rest.length) {
    if (value === undefined) delete next[key]
    else next[key] = cloneThemeData(value)
  } else {
    const previous = next[key]
    const branch = previous && typeof previous === 'object' && !('ref' in previous) ? previous as Record<string, unknown> : {}
    const edited = editPath(branch, rest, value)
    if (Object.keys(edited).length) next[key] = edited
    else delete next[key]
  }
  return next
}

export function useThemeStudio(options: { historyLimit?: number } = {}) {
  const requestedLimit = options.historyLimit ?? 50
  const limit = Number.isFinite(requestedLimit) ? Math.min(100, Math.max(1, Math.floor(requestedLimit))) : 50
  const draft = shallowRef(createDefaultThemeDraft())
  deepFreeze(draft.value)
  const previewDraft = shallowRef(draft.value)
  const compiled = shallowRef(compileStudioDraft(draft.value))
  const issues = shallowRef<DraftIssue[]>([])
  const pending = shallowRef(false)
  const past = shallowRef<YokThemeDraft[]>([])
  const future = shallowRef<YokThemeDraft[]>([])
  let timer: ReturnType<typeof setTimeout> | undefined

  function show(next: YokThemeDraft) {
    deepFreeze(next)
    draft.value = next
    pending.value = true
    issues.value = []
    clearTimeout(timer)
    timer = setTimeout(() => {
      try {
        compiled.value = compileStudioDraft(next)
        previewDraft.value = next
      } catch (error) {
        issues.value = [describeDraftError(error)]
      } finally {
        pending.value = false
      }
    }, 80)
  }

  function commit(next: YokThemeDraft) {
    if (stableJson(next) === stableJson(draft.value)) return
    past.value = [...past.value, draft.value].slice(-limit)
    future.value = []
    show(next)
  }

  function undo() {
    const previous = past.value[past.value.length - 1]
    if (!previous) return
    future.value = [draft.value, ...future.value]
    past.value = past.value.slice(0, -1)
    show(previous)
  }

  function redo() {
    const [next, ...rest] = future.value
    if (!next) return
    past.value = [...past.value, draft.value]
    future.value = rest
    show(next)
  }

  if (getCurrentScope()) onScopeDispose(() => clearTimeout(timer))
  const audit = computed(() => {
    if (issues.value.length) return auditInvalidDraft(issues.value)
    const previous = auditThemeDraft(previewDraft.value, compiled.value)
    return pending.value ? { ...previous, canPackage: false } : previous
  })
  return {
    draft: computed(() => draft.value), previewDraft: computed(() => previewDraft.value), compiled, issues, audit, pending,
    isDirty: computed(() => stableJson(draft.value) !== stableJson(official(draft.value))),
    canUndo: computed(() => past.value.length > 0), canRedo: computed(() => future.value.length > 0),
    setSelection(selection: Partial<Selection>) { commit({ ...draft.value, ...selection }) },
    setOverride(path: string, value: YokTokenValue | undefined) {
      if (!isTokenPath(path)) {
        issues.value = [{ path, message: '请输入包含分层名称的有效 Token 路径。' }]
        return
      }
      commit({ ...draft.value, overrides: editPath(draft.value.overrides, path.split('.'), value) })
    },
    undo, redo, reset() { commit(official(draft.value)) },
    importDraft(input: unknown) {
      const result = parseThemeDraft(input)
      if (result.ok) commit(cloneThemeData(result.draft))
      return result
    }
  }
}

export type ThemeStudioStore = ReturnType<typeof useThemeStudio>
