<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { YButton, YConfigProvider, YInput, YSelect } from '@yok-ui/core'
import { themeFamilies, type YokThemeDensitySelection, type YokThemeMode } from '@yok-ui/themes'
import { isResourceStorageKey, persistResource, readResources } from './resourceStorage'
import type { Decisions } from './resourceMerge'
import ResourcePane from './ResourcePane.vue'
import { resources, statusOptions, type Resource } from './resources'

defineProps<{ content?: string; auditTarget?: unknown }>()
const records = ref(resources.map(row => ({ ...row })))
const query = ref('')
const filter = ref('all')
const comparing = ref(false)
const notice = ref('')
const filters = [{ value: 'all', label: '全部状态' }, ...statusOptions]
const rows = computed(() => {
  const term = query.value.trim().toLocaleLowerCase()
  return records.value.filter(row => (filter.value === 'all' || row.status === filter.value)
    && (row.name.toLocaleLowerCase().includes(term) || row.id.toLowerCase().includes(term)))
})
const modes: { value: YokThemeMode; label: string }[] = [
  { value: 'light', label: '日间' }, { value: 'dark', label: '夜间' }, { value: 'high-contrast', label: '高对比' }
]
const presets = themeFamilies.flatMap(family => modes.map(mode => ({
  value: family.id + '/' + mode.value, label: family.label + ' · ' + mode.label, family: family.id, mode: mode.value
})))
const preset = ref('editorial/light')
const comparison = computed(() => presets.find(item => item.value === preset.value)!)
const density = ref<YokThemeDensitySelection>('family')
const densities = [
  { value: 'family', label: '沿用家族' }, { value: 'compact', label: '紧凑' },
  { value: 'standard', label: '标准' }, { value: 'comfortable', label: '舒适' }
]
function reset() {
  query.value = ''
  filter.value = 'all'
}
function restore() {
  try {
    const { rows, recovered } = readResources()
    records.value = rows
    notice.value = recovered ? '部分本地记录格式异常，已显示对应的初始数据。' : ''
  } catch {
    notice.value = '无法读取本地记录，请检查浏览器存储权限。'
  }
}
function sync(event: StorageEvent) {
  if (isResourceStorageKey(event.key)) restore()
}
onMounted(() => {
  restore()
  window.addEventListener('storage', sync)
})
onBeforeUnmount(() => window.removeEventListener('storage', sync))

async function save(row: Resource, expected: Resource, decisions: Decisions) {
  const result = await persistResource(row, expected, decisions)
  records.value = result.rows
  notice.value = (result.merged ? '已合并保存「' : '已保存「') + result.saved.name + '」' + (rows.value.some(item => item.id === row.id) ? '。' : '，该资源已移出当前筛选结果。')
}
</script>

<template>
  <div class="resource-editor vp-raw">
    <div class="resource-tools">
      <YInput class="resource-search" v-model="query" type="search" clearable label="搜索资源" placeholder="名称或编号" />
      <YSelect label="筛选状态" :model-value="filter" :options="filters" @update:model-value="filter = String($event)" />
      <YButton variant="secondary" :aria-pressed="comparing" @click="comparing = !comparing">{{ comparing ? '关闭对照' : '对照主题' }}</YButton>
    </div>
    <div v-if="comparing" class="resource-tools resource-comparison">
      <YSelect label="对照主题" :model-value="preset" :options="presets" @update:model-value="preset = String($event)" />
      <YSelect label="对照密度" :model-value="density" :options="densities" @update:model-value="density = $event as YokThemeDensitySelection" />
    </div>
    <p class="resource-summary" role="status">共 {{ rows.length }} 项资源<span v-if="notice"> · {{ notice }}</span></p>
    <div class="resource-panes">
      <YConfigProvider class="resource-surface">
        <ResourcePane :title="comparing ? '当前主题' : '资源清单'" :rows="rows" :records="records" :save-record="save" @reset="reset" />
      </YConfigProvider>
      <YConfigProvider v-if="comparing" class="resource-surface" :theme-family="comparison.family" :theme-mode="comparison.mode" :theme-density="density">
        <ResourcePane title="对照主题" :rows="rows" :records="records" :save-record="save" @reset="reset">
          <template #appearance>
            <YSelect label="预览主题" :model-value="preset" :options="presets" @update:model-value="preset = String($event)" />
          </template>
        </ResourcePane>
      </YConfigProvider>
    </div>
  </div>
</template>

<style scoped>
.resource-editor { min-width: 0; padding: clamp(.75rem, 2%, 1.5rem); }
.resource-tools { display: flex; flex-wrap: wrap; gap: .75rem; align-items: end; }
.resource-search { flex: 1 1 12rem; min-width: 0; }
.resource-comparison { margin-top: 1rem; }
.resource-summary { color: var(--yok-color-textMuted); font-variant-numeric: tabular-nums; margin: 1rem 0 .5rem; font-size: .875rem; }
.resource-panes { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%, 19rem),1fr)); gap: .75rem; }
.resource-surface { min-width: 0; border: 1px solid var(--yok-color-border); border-radius: var(--yok-primitive-radius-card); background-image: var(--yok-semantic-surface-image, none); }
</style>
