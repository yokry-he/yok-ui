<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { YSelect } from '@yok-ui/core'
import { resolveRuntimeTarget, runtimeCategories, runtimeExamples } from '../../../data/themeRuntimeMatrix'
import type { ComponentFamily } from '../../../data/componentRegistry'
import type { ThemeStudioPreviewProps } from '../../../theme-studio/previewRegistry'
import PreviewFrame from './PreviewFrame.vue'

const props = defineProps<ThemeStudioPreviewProps>()
const RuntimeSample = defineAsyncComponent(() => import('./RuntimeSample.vue'))
const category = ref<ComponentFamily>('basic')
const requested = computed(() => props.auditTarget && resolveRuntimeTarget(props.auditTarget.component, props.auditTarget.state))
const visible = computed(() => runtimeExamples.filter(example => example.category === category.value))
const options = runtimeCategories.map(item => ({ label:item.label, value:item.id }))

watch(() => props.auditTarget, () => {
  if (requested.value) category.value = requested.value.example.category
}, { immediate:true, deep:true })

function chooseCategory(value: string | string[]) {
  const item = runtimeCategories.find(category => category.id === value)
  if (item) category.value = item.id
}
</script>

<template>
  <PreviewFrame scene="components" :content="content">
    <template #toolbar><div class="preview-frame-toolbar"><YSelect :model-value="category" :options="options" label="组件分类" @update:model-value="chooseCategory" /></div></template>
    <div class="runtime-category-samples">
      <RuntimeSample v-for="example in visible" :key="`${example.id}-${requested?.example.id === example.id ? requested.state : 'default'}`"
        :example="example" :content="content" :state="requested?.example.id === example.id ? requested.state : 'default'"
        :locate="requested?.example.id === example.id" :request-id="auditTarget?.requestId" />
    </div>
  </PreviewFrame>
</template>

<style scoped>
.runtime-category-samples { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr)); gap:.7rem; padding:.85rem; }
</style>
