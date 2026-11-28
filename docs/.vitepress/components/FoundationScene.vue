<script setup lang="ts">
import { reactive, ref, useId } from 'vue'
import { YButton, YInput, YModal, YRadioGroup, YSelect, YSwitch, YTable, YTag } from '@yok-ui/core'

const props = defineProps<{ projectInputId?: string }>()
const localId = useId()
const inputId = props.projectInputId ?? localId
const visibility = [{ label: '团队成员', value: 'team' }, { label: '仅自己', value: 'private' }]
const saved = reactive({ name: '设计工作室', scope: 'team', notify: true })
const draft = reactive({ ...saved })
const error = ref('')
const notice = ref('')
const people = ref([
  { id: 'lin', name: '林悦', role: '管理员', joined: true },
  { id: 'chen', name: '陈宇', role: '编辑者', joined: true },
  { id: 'zhou', name: '周宁', role: '查看者', joined: false }
])
const columns = [{ key: 'name', label: '姓名' }, { key: 'role', label: '角色' }, { key: 'joined', label: '状态' }]
const roles = ['管理员', '编辑者', '查看者'].map(value => ({ label: value, value }))
const editing = ref<typeof people.value[number]>()
const role = ref('')
function edit(person: typeof people.value[number]) {
  editing.value = person
  role.value = person.role
}
function confirmRole() {
  if (!editing.value) return
  editing.value.role = role.value
  notice.value = '已更新' + editing.value.name + '的权限。'
  editing.value = undefined
}
function save() {
  if (!draft.name.trim()) {
    error.value = '请输入项目名称'
    document.getElementById(inputId)?.focus()
    return
  }
  draft.name = draft.name.trim()
  Object.assign(saved, draft)
  notice.value = '项目设置已保存。'
}
function reset() {
  Object.assign(draft, saved)
  error.value = ''
  notice.value = '已恢复上次保存的设置。'
}
</script>

<template>
  <section class="foundation-panel">
    <h2 class="foundation-heading">基本信息</h2>
    <form class="foundation-form" @submit.prevent="save">
      <YInput :id="inputId" v-model="draft.name" label="项目名称" :error="error" @update:model-value="error = ''" />
      <YSelect label="可见范围" :model-value="draft.scope" :options="visibility" @update:model-value="draft.scope = String($event)" />
      <YSwitch v-model="draft.notify" label="接收通知" />
      <div class="foundation-actions"><YButton variant="primary" native-type="submit">保存更改</YButton><YButton variant="secondary" @click="reset">取消</YButton></div>
    </form>
  </section>
  <section class="foundation-panel">
    <h2 class="foundation-heading">项目成员</h2>
    <YTable :columns="columns" :data="people" compact>
      <template #cell-role="{ row }"><YButton variant="ghost" size="sm" :aria-label="'编辑' + row.name + '的权限'" @click="edit(people.find(person => person.id === row.id)!)">{{ row.role }}</YButton></template>
      <template #cell-joined="{ row }"><YTag :tone="row.joined ? 'brand' : 'neutral'">{{ row.joined ? '已加入' : '待确认' }}</YTag></template>
    </YTable>
  </section>
  <p role="status">{{ notice }}</p>
  <YModal :open="!!editing" title="编辑权限" :description="'为' + (editing?.name ?? '') + '设置项目角色'" @close="editing = undefined">
    <YRadioGroup v-model="role" label="项目角色" direction="vertical" :options="roles" />
    <template #footer><div class="foundation-actions foundation-footer"><YButton variant="secondary" @click="editing = undefined">取消</YButton><YButton variant="primary" @click="confirmRole">确认</YButton></div></template>
  </YModal>
</template>

<style scoped>
.foundation-actions { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; }
.foundation-footer { justify-content: flex-end; width: 100%; }
.foundation-panel { min-width: 0; border: 1px solid var(--yok-color-border); background-color: var(--yok-color-surface); background-image: var(--yok-semantic-surface-image, none); padding: clamp(.85rem, 3vw, 1.75rem); border-radius: var(--yok-radius-lg); }
.foundation-heading { margin: 0 0 1rem; font-size: 1.25rem; font-weight: 650; }
.foundation-form { display: grid; gap: 1rem; }
</style>
