<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import { YButton, YDrawer, YFormItem, YInput, YRadioGroup, YSelect, YTable, YTag } from '@yok-ui/core'
import { displayValue, editableFields, mergeField, type Decisions, type Field, type Side } from './resourceMerge'
import { DuplicateResourceName, readResources, ResourceConflict } from './resourceStorage'
import { statusOptions, type Resource, type ResourceStatus } from './resources'

const props = defineProps<{ rows: Resource[]; records: Resource[]; title: string; saveRecord: (row: Resource, expected: Resource, decisions: Decisions) => Promise<void> }>()
const emit = defineEmits<{ reset: [] }>()
const columns = [{ key: 'name', label: '资源' }, { key: 'status', label: '状态' }, { key: 'actions', label: '操作' }]
const options = [...statusOptions]
const formId = useId()
const heading = ref<HTMLElement>()
const draft = ref<Resource>()
const original = ref<Resource>()
const conflict = ref<Resource>()
const conflictHeading = ref<HTMLElement>()
const reloadError = ref('')
const error = ref('')
const saving = ref(false)
const failed = ref(false)
const decisions = ref<Decisions>({})
const sideOptions = [{ value: 'draft', label: '保留草稿' }, { value: 'latest', label: '保留最新' }]
const comparisons = computed(() => {
  const base = original.value
  const local = draft.value
  const latest = conflict.value
  if (!base || !local || !latest) return []
  return editableFields.map(({ key, label }) => {
    const value = key === 'name' ? local.name.trim() : local.status
    return { key, label, original: base[key], draft: value, latest: latest[key],
      ...mergeField(base[key], value, latest[key], decisions.value[key]) }
  })
})
const unresolved = computed(() => comparisons.value.some(field => field.needsChoice && !field.side))
function choose(key: Field, side: Side) {
  const field = comparisons.value.find(item => item.key === key)!
  decisions.value[key] = { side, draft: field.draft, latest: field.latest }
}
let opener: HTMLElement | null = null

function edit(id: string, event: MouseEvent) {
  const row = props.records.find(item => item.id === id)
  if (!row) return
  failed.value = false
  decisions.value = {}
  conflict.value = undefined
  reloadError.value = ''
  original.value = { ...row }
  opener = event.currentTarget as HTMLElement
  draft.value = { ...row }
  error.value = ''
}

async function close() {
  if (saving.value) return
  draft.value = undefined
  await nextTick()
  const target = opener?.isConnected ? opener : heading.value
  target?.focus({ preventScroll: true })
}

function loadLatest() {
  if (saving.value || !draft.value) return
  try {
    const current = readResources().rows.find(row => row.id === draft.value?.id)!
    original.value = current
    draft.value = { ...current }
    decisions.value = {}
    conflict.value = undefined
    failed.value = false
    error.value = ''
    reloadError.value = ''
    void nextTick(() => document.getElementById(formId + '-name')?.focus())
  } catch {
    reloadError.value = '读取最新版本失败，请检查存储权限后重试。'
  }
}

async function save() {
  const expected = original.value
  if (saving.value || !draft.value || !expected || unresolved.value) return
  const name = draft.value.name.trim()
  error.value = name ? '' : '请输入资源名称。'
  if (error.value) {
    document.getElementById(formId + '-name')?.focus()
    return
  }
  saving.value = true
  failed.value = false
  try {
    await props.saveRecord({ ...draft.value, name }, expected, { ...decisions.value })
  } catch (cause) {
    if (cause instanceof ResourceConflict) {
      conflict.value = cause.latest
      reloadError.value = ''
      void nextTick(() => conflictHeading.value?.focus())
    } else if (cause instanceof DuplicateResourceName) {
      error.value = '这个名称已被使用，请换一个名称。'
      void nextTick(() => document.getElementById(formId + '-name')?.focus())
    } else {
      failed.value = true
    }
    return
  } finally {
    saving.value = false
  }
  await close()
}
</script>

<template>
  <section class="resource-pane">
    <h3 ref="heading" class="resource-pane__title" tabindex="-1">{{ title }}</h3>
    <YTable :columns="columns" :data="rows" compact>
      <template #cell-name="{ row }"><strong class="resource-name">{{ row.name }}</strong><small class="resource-id">{{ row.id }}</small></template>
      <template #cell-status="{ row }"><YTag :tone="row.status === 'ready' ? 'success' : row.status === 'draft' ? 'warning' : 'neutral'">{{ options.find(item => item.value === row.status)?.label }}</YTag></template>
      <template #cell-actions="{ row }"><YButton size="sm" variant="secondary" :aria-label="'编辑' + row.name" @click="edit(String(row.id), $event)">编辑</YButton></template>
      <template #empty><p>没有符合条件的资源</p><YButton variant="secondary" @click="emit('reset')">清除筛选</YButton></template>
    </YTable>
    <YDrawer :open="!!draft" title="编辑资源" :description="draft?.id" @close="close">
      <form v-if="draft" :id="formId" class="resource-form" :aria-busy="saving" @submit.prevent="save()">
        <YFormItem :prop="formId + '-name'" :label-for="formId + '-name'" label="资源名称" required :error="error" hint="名称会显示在资源清单中。">
          <template #default="{ labelFor, invalid, messageId }">
            <YInput :id="labelFor" v-model="draft.name" :disabled="saving" :invalid="invalid" :aria-describedby="messageId" @update:model-value="error = ''" />
          </template>
        </YFormItem>
        <YSelect label="资源状态" :disabled="saving" :model-value="draft.status" :options="options" @update:model-value="draft.status = $event as ResourceStatus" />
        <slot name="appearance" />
      </form>
      <p v-if="saving" role="status">正在保存…</p>
      <p v-else-if="failed" role="alert" class="resource-error">保存失败，编辑内容已保留。请检查浏览器存储权限或可用空间后重试。</p>
      <section v-if="conflict" class="resource-conflict">
        <h3 ref="conflictHeading" tabindex="-1" role="alert">数据已更新，当前草稿已保留</h3>
        <section v-for="field in comparisons" :key="field.key" class="resource-field">
          <h4 class="resource-field__title">{{ field.label }}</h4>
          <dl class="resource-values">
            <dt>原始值</dt><dd class="resource-value">{{ displayValue(field.key, field.original) }}</dd>
            <dt>当前草稿</dt><dd class="resource-value">{{ displayValue(field.key, field.draft) }}</dd>
            <dt>最新版本</dt><dd class="resource-value">{{ displayValue(field.key, field.latest) }}</dd>
          </dl>
          <YRadioGroup v-if="field.needsChoice" :label="field.label + '保留哪一边'" :model-value="field.side"
            :options="sideOptions" :disabled="saving" @update:model-value="choose(field.key, $event as Side)" />
          <p v-else class="resource-auto">自动采用：{{ displayValue(field.key, field.value) }}</p>
        </section>
        <p v-if="reloadError" class="resource-error" role="alert">{{ reloadError }}</p>
        <YButton variant="secondary" :disabled="saving" @click="loadLatest">载入最新版本</YButton>
      </section>
      <template #footer><YButton variant="secondary" :disabled="saving" @click="close">取消</YButton><YButton v-if="conflict" :disabled="unresolved" :loading="saving" @click="save()">保存合并结果</YButton><YButton v-else class="resource-submit" variant="primary" native-type="submit" :form="formId" :loading="saving">{{ saving ? '正在保存…' : failed ? '重试保存' : '保存更改' }}</YButton></template>
    </YDrawer>
  </section>
</template>

<style scoped>
.resource-submit { min-inline-size: 7.5em; }
.resource-pane { --yok-table-min-width: 0; min-width: 0; padding: clamp(.65rem, 2%, 1.25rem); }
.resource-pane__title { margin: 0 0 .75rem; font-size: 1rem; }
.resource-id { display: block; color: var(--yok-color-textMuted); font-variant-numeric: tabular-nums; }
.resource-name { overflow-wrap: anywhere; }
.resource-form { display: grid; gap: 1rem; }
.resource-conflict { margin-top: 1rem; padding: 1rem; border: 1px solid var(--yok-color-border); border-radius: var(--yok-radius-md); }
.resource-field { padding-block: .8rem; border-top: 1px solid var(--yok-color-border); }
.resource-field__title, .resource-auto { margin: .3rem 0; }
.resource-values { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: .25rem .75rem; }
.resource-value { margin: 0; overflow-wrap: anywhere; }
.resource-error { margin-top: -.5rem; color: var(--yok-color-danger); font-size: .875rem; }
</style>
