<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, ref, useId, watch } from 'vue'
import { YButton, YCard, YInput, YMessage, YModal, YRate, YSelect, YTable, YTabs, YTag, YThemeProvider, YTooltip } from '@yok-ui/core'
import type { RuntimeExampleEntry, RuntimeState } from '../../../data/themeRuntimeMatrix'
import type { ThemeStudioPreviewContent } from '../../../theme-studio/previewRegistry'
import { previewCopy } from './previewContent'

const props = withDefaults(defineProps<{
  example: RuntimeExampleEntry
  state?: RuntimeState
  content?: ThemeStudioPreviewContent
  locate?: boolean
  requestId?: string | number
}>(), { state: 'default' })

// 非核心包只在选中对应分类时加载。
const YMetricCard = defineAsyncComponent(() => import('@yok-ui/admin').then(module => module.YMetricCard))
const YProfileCard = defineAsyncComponent(() => import('@yok-ui/brand').then(module => module.YProfileCard))
const YCodeBlock = defineAsyncComponent(() => import('@yok-ui/product').then(module => module.YCodeBlock))

const copy = computed(() => previewCopy(props.content))
const host = ref<HTMLElement>()
const controlId = useId()
const text = ref<string>()
const field = computed({ get: () => text.value ?? (props.state === 'error' ? '' : copy.value.note), set: value => { text.value = value } })
const choice = ref<string | string[]>(props.state === 'selected' ? 'trail' : '')
const rate = ref(props.state === 'selected' ? 4 : 3)
const selectedRows = ref<string[]>(props.state === 'selected' ? ['trail'] : [])
const tab = ref(props.state === 'selected' ? 'history' : 'overview')
const modal = ref(false)
const dismissed = ref(false)
const saved = ref(false)
const disabled = computed(() => props.state === 'disabled')
const choices = computed(() => [{ value:'trail', label:copy.value.note }, { value:'coast', label:copy.value.alternate }])
const columns = computed(() => [{ key:'name', label:copy.value.field, sortable:true }, { key:'status', label:copy.value.state }])
const rows = computed(() => [
  { id:'trail', name:copy.value.note, status:copy.value.published },
  { id:'coast', name:copy.value.alternate, status:copy.value.draft }
])
const tabs = computed(() => [{ value:'overview', label:copy.value.overview }, { value:'history', label:copy.value.history }])

async function showRequestedState() {
  await nextTick()
  const root = host.value
  if (!root) return
  const control = root.querySelector<HTMLElement>('[role="combobox"], input:not([disabled]), button:not([disabled])')
  if (props.example.id === 'select' && props.state === 'loading' && control?.getAttribute('aria-expanded') !== 'true') {
    control?.click()
  }
  if (props.example.id === 'modal' && props.state === 'focus') {
    modal.value = true
    return
  }
  if (props.state === 'focus' || props.locate) {
    const target = props.state === 'focus' ? control ?? root : root
    target.focus({ preventScroll: true })
    target.scrollIntoView?.({ block:'nearest', inline:'nearest' })
  }
}
onMounted(showRequestedState)
watch(() => [props.locate, props.requestId], showRequestedState, { flush:'post' })
</script>

<template>
  <article ref="host" class="preview-sample" :class="{ 'preview-sample--located': locate }" tabindex="-1"
    :data-testid="`sample-${example.id}-${state}`" :data-component="example.id" :data-state="state"
    :aria-label="`${example.label} · ${example.name}`">
    <header class="preview-sample__heading"><strong>{{ example.label }}</strong><code class="preview-sample__name">{{ example.name }}</code></header>
    <div class="preview-sample__body">
      <template v-if="example.id === 'button'">
        <YButton variant="primary" :class="['preview-action', `preview-action--${state}`]" :disabled="disabled" :loading="state === 'loading'"
          @click="saved = !saved">{{ copy.save }}</YButton>
        <output v-if="saved" class="preview-sample__result">{{ copy.saved }}</output>
      </template>
      <YInput v-else-if="example.id === 'input'" :id="controlId" v-model="field" :label="copy.field" :disabled="disabled" :error="state === 'error' && !field.trim() ? copy.error : ''" />
      <YSelect v-else-if="example.id === 'select'" :id="controlId" v-model="choice" :options="choices" :label="copy.options" :placeholder="copy.options"
        :disabled="disabled" :loading="state === 'loading'" :loading-text="copy.loading" :error="state === 'error' && !choice ? copy.error : ''" />
      <YRate v-else-if="example.id === 'rate'" v-model="rate" :label="copy.note" :readonly="state === 'readonly'" :disabled="disabled" />
      <template v-else-if="example.id === 'message'">
        <YMessage v-if="!dismissed" :tone="state === 'error' ? 'danger' : 'success'" :role="state === 'error' ? 'alert' : 'status'"
          :title="state === 'error' ? copy.error : copy.saved" closable @close="dismissed = true">{{ copy.note }}</YMessage>
        <YButton v-else @click="dismissed = false">{{ copy.dialog }}</YButton>
      </template>
      <YTooltip v-else-if="example.id === 'tooltip'" :content="copy.hint" :disabled="disabled"
        :open="state === 'hover' || state === 'focus' ? true : undefined" trigger="click">
        <YButton :disabled="disabled">{{ copy.dialog }}</YButton>
      </YTooltip>
      <template v-else-if="example.id === 'modal'">
        <YButton @click="modal = true">{{ copy.dialog }}</YButton>
        <YModal :open="modal" :title="copy.dialog" :description="copy.hint" @close="modal = false">
          <p>{{ copy.note }}</p><YButton variant="primary" @click="modal = false">{{ copy.dismiss }}</YButton>
        </YModal>
      </template>
      <YTabs v-else-if="example.id === 'tabs'" :id="controlId" v-model="tab" :tabs="tabs" :aria-label="copy.guide">
        <p>{{ tab === 'overview' ? copy.description : copy.saved }}</p>
      </YTabs>
      <YCard v-else-if="example.id === 'card'" :title="copy.note" :description="copy.description"><YTag tone="success">{{ copy.published }}</YTag></YCard>
      <YTable v-else-if="example.id === 'table'" v-model:selected-row-keys="selectedRows" :columns="columns" :data="rows"
        :caption="copy.features" :loading="state === 'loading'" :loading-text="copy.loading" selectable />
      <YCodeBlock v-else-if="example.id === 'code-block'" language="Vue" code="&lt;YButton variant=&quot;primary&quot; /&gt;" />
      <YMetricCard v-else-if="example.id === 'metric-card'" :label="copy.published" :value="24" trend="+8%" tone="success" />
      <YProfileCard v-else-if="example.id === 'profile-card'" :name="copy.author" :role="copy.brand" :bio="copy.description" :tags="[copy.note]" />
      <YThemeProvider v-else-if="example.id === 'theme-provider'"><YTag tone="info">{{ copy.brand }}</YTag></YThemeProvider>
    </div>
  </article>
</template>

<style scoped>
.preview-sample { display:grid; gap:.85rem; min-width:0; padding:clamp(.75rem,3cqi,1.15rem); border:1px solid var(--preview-line); border-radius:var(--yok-primitive-radius-card,var(--yok-radius-md)); background:var(--preview-paper); }
.preview-sample--located { border-color:var(--yok-semantic-focus-ring-color,var(--preview-accent)); }
.preview-sample:focus-visible { outline:var(--yok-semantic-focus-ring-width,2px) solid var(--yok-semantic-focus-ring-color,var(--preview-accent)); outline-offset:-2px; }
.preview-sample__heading { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:.3rem; }
.preview-sample__name { font:.78em/1.4 ui-monospace, monospace; color:var(--preview-muted); }
.preview-sample__body { display:grid; gap:.65rem; min-width:0; align-items:start; }
.preview-action { justify-self:start; max-width:100%; }
.preview-action--hover { background:var(--yok-semantic-action-primary-hover,var(--preview-accent)); box-shadow:var(--yok-components-button-primary-shadow,var(--yok-shadow-soft)); }
.preview-action--pressed { background:var(--yok-semantic-action-primary-active,var(--preview-accent)); transform:translateY(1px); }
.preview-sample__result { color:var(--yok-semantic-status-success,var(--yok-color-success)); }
</style>
