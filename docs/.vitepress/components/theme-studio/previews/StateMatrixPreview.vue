<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { YSelect } from '@yok-ui/core'
import { resolveRuntimeTarget, runtimeExamples, runtimeStates, type RuntimeComponentId, type RuntimeState } from '../../../data/themeRuntimeMatrix'
import type { ThemeStudioPreviewProps } from '../../../theme-studio/previewRegistry'
import PreviewFrame from './PreviewFrame.vue'
import RuntimeSample from './RuntimeSample.vue'

const props = defineProps<ThemeStudioPreviewProps>()
const componentId = ref<RuntimeComponentId>('button')
const state = ref<RuntimeState>('default')
const auditLocated = ref(false)
const example = computed(() => runtimeExamples.find(item => item.id === componentId.value)!)
const options = runtimeExamples.map(item => ({ label:item.label, value:item.id }))
const stateOptions = computed(() => runtimeStates.filter(item => (example.value.states as readonly RuntimeState[]).includes(item.id)).map(item => ({ value:item.id, label:item.label })))

watch(() => props.auditTarget, target => {
  const hit = target && resolveRuntimeTarget(target.component, target.state)
  auditLocated.value = Boolean(hit)
  if (hit) {
    componentId.value = hit.example.id
    state.value = hit.state
  }
}, { immediate:true, deep:true })

function chooseComponent(value: string | string[]) {
  const hit = typeof value === 'string' && resolveRuntimeTarget(value)
  if (!hit) return
  auditLocated.value = false
  componentId.value = hit.example.id
  state.value = 'default'
}

function chooseState(value: string | string[]) {
  const option = stateOptions.value.find(item => item.value === value)
  if (!option) return
  auditLocated.value = false
  state.value = option.value
}
</script>

<template>
  <PreviewFrame scene="states" :content="content">
    <template #toolbar>
      <div class="preview-frame-toolbar">
        <YSelect :model-value="componentId" :options="options" label="检查组件" @update:model-value="chooseComponent" />
        <YSelect :model-value="state" :options="stateOptions" label="交互状态" @update:model-value="chooseState" />
      </div>
    </template>
    <div class="state-matrix-sample"><RuntimeSample :key="`${componentId}-${state}`" :example="example" :state="state" :content="content" :locate="auditLocated" :request-id="auditTarget?.requestId" /></div>
  </PreviewFrame>
</template>

<style scoped>
.state-matrix-sample { padding:.85rem; }
</style>
