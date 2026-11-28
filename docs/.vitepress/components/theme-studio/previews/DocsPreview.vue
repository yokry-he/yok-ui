<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import { YAlert, YButton, YInput, YTable } from '@yok-ui/core'
import type { ThemeStudioPreviewProps } from '../../../theme-studio/previewRegistry'
import { previewCopy } from './previewContent'
import PreviewFrame from './PreviewFrame.vue'

const props = defineProps<ThemeStudioPreviewProps>()
const copy = computed(() => previewCopy(props.content))
const edited = ref<string>()
const name = computed({ get: () => edited.value ?? copy.value.note, set: value => { edited.value = value } })
const inputId = useId()
const example = ref<HTMLElement>()
const bodyCopy = ref<HTMLElement>()
const api = ref<HTMLElement>()
const columns = computed(() => [{ key: 'prop', label: 'Prop' }, { key: 'description', label: copy.value.purpose }])
const rows = computed(() => [
  { id: 'model', prop: 'modelValue', description: copy.value.field },
  { id: 'error', prop: 'error', description: copy.value.error }
])

function locate(section?: HTMLElement) {
  section?.focus({ preventScroll: true })
  section?.scrollIntoView?.({ block: 'nearest' })
}
async function locateAuditText() {
  if (props.auditTarget?.component !== 'text') return
  await nextTick()
  locate(bodyCopy.value)
}

onMounted(locateAuditText)
watch(() => props.auditTarget, locateAuditText, { deep: true, flush: 'post' })
</script>

<template>
  <PreviewFrame scene="docs" :content="content">
    <div class="field-doc-layout">
      <nav class="field-doc-menu" :aria-label="copy.guide">
        <strong>{{ copy.guide }}</strong>
        <a class="field-doc-link" href="/guide/installation" target="_blank" rel="noopener">{{ copy.install }}</a>
        <a class="field-doc-link" href="/components/input" target="_blank" rel="noopener">YInput</a>
      </nav>
      <article class="field-doc-body preview-stack">
        <h2 class="field-doc-heading">{{ copy.field }}</h2>
        <p ref="bodyCopy" tabindex="-1" data-testid="sample-text-default" class="field-doc-copy">{{ copy.description }}</p>
        <YAlert tone="info" :title="copy.hint" />
        <section ref="example" tabindex="-1" class="preview-stack">
          <h3 class="field-doc-subtitle">{{ copy.example }}</h3>
          <YInput :id="inputId" v-model="name" :label="copy.field" :error="name.trim() ? '' : copy.error" />
          <output :for="inputId">{{ name }}</output>
          <pre class="preview-code"><code>&lt;YInput v-model="name" /&gt;</code></pre>
        </section>
        <section ref="api" tabindex="-1" class="preview-stack"><h3 class="field-doc-subtitle">API</h3><YTable :columns="columns" :data="rows" caption="YInput API" compact /></section>
      </article>
      <nav class="field-doc-outline" :aria-label="copy.outline">
        <strong>{{ copy.outline }}</strong>
        <YButton class="field-doc-link" link @click="locate(example)">{{ copy.example }}</YButton>
        <YButton class="field-doc-link" link @click="locate(api)">API</YButton>
      </nav>
    </div>
  </PreviewFrame>
</template>

<style scoped>
.field-doc-layout { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; padding: clamp(.85rem,4cqi,1.7rem); }
.field-doc-menu,.field-doc-outline { display:flex; gap:.6rem; align-items:baseline; flex-wrap:wrap; color: var(--preview-muted); font-size:.85em; }
.field-doc-link { color: var(--preview-accent); text-align: start; text-decoration: underline; text-underline-offset: .2em; font: inherit; }
.field-doc-body { min-width:0; }
.field-doc-heading,.field-doc-subtitle { border: 0; margin: 0; padding: 0; line-height: 1.2; }
.field-doc-heading { font-size:clamp(1.5rem,5cqi,2.5rem); }
.field-doc-subtitle { font-size:1.13em; }
.field-doc-copy:focus { outline: 2px solid var(--yok-semantic-focus-ring-color,var(--preview-accent)); outline-offset: .2rem; }
.field-doc-copy { margin:0; color:var(--preview-muted); }
@container (min-width: 45rem) {
  .field-doc-layout { grid-template-columns: minmax(5rem,.65fr) minmax(0,3fr) minmax(5rem,.65fr); }
  .field-doc-menu,.field-doc-outline { flex-direction:column; align-items:flex-start; }
}
</style>
