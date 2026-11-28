<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { builtinYokFonts, YButton, YColorPicker, YInput, YRadioGroup, YSelect } from '@yok-ui/core'
import { createThemeVariableName, darkSkinOptions, themeFamilies, type YokThemeDraft } from '@yok-ui/themes'
import type { useThemeStudio } from '../../theme-studio/useThemeStudio'

const props = defineProps<{ studio: ReturnType<typeof useThemeStudio>; token?: string }>()
const { draft, compiled } = props.studio
const advanced = ref<HTMLDetailsElement>()
const tokenEditor = ref<HTMLElement>()
const path = ref('semantic.focus.ringColor')
const editValue = ref('')
const variables = computed(() => compiled.value.variables)
const tokenValue = computed(() => variables.value[createThemeVariableName(path.value)] ?? '')
const hasOverride = computed(() => {
  let value: unknown = draft.value.overrides
  for (const key of path.value.split('.')) {
    if (!value || typeof value !== 'object' || !(key in value)) return false
    value = (value as Record<string, unknown>)[key]
  }
  return value !== undefined
})
const paths = computed(() => {
  const names: string[] = []
  function visit(tree: object, prefix = '') {
    for (const [key, value] of Object.entries(tree)) {
      const full = prefix ? prefix + '.' + key : key
      if (typeof value === 'object' && value !== null && !('ref' in value)) visit(value, full)
      else names.push(full)
    }
  }
  visit(compiled.value.definition)
  return names.sort().map(value => ({ value, label: value }))
})
watch([path, tokenValue], () => { editValue.value = tokenValue.value }, { immediate: true })
watch(() => props.token, async value => {
  if (!value || !paths.value.some(item => item.value === value)) return
  await nextTick()
  path.value = value
  if (advanced.value) advanced.value.open = true
  await nextTick()
  if (tokenEditor.value?.getClientRects().length) tokenEditor.value.querySelector('input')?.focus()
}, { immediate: true })
const densityOptions = [
  { label: '沿用家族', value: 'family' }, { label: '紧凑', value: 'compact' },
  { label: '标准', value: 'standard' }, { label: '舒适', value: 'comfortable' }
]
const fontOptions = [{ label: '沿用家族', value: 'family' },
  ...Object.values(builtinYokFonts).map(item => ({ value: item.name, label: item.label }))]
const modeOptions = [
  { label: '日间', value: 'light' }, { label: '夜间', value: 'dark' }, { label: '高对比', value: 'high-contrast' }
]
const motionOptions = [
  { label: '关闭', value: 'none' }, { label: '轻微', value: 'subtle' }, { label: '丰富', value: 'expressive' }
]
const swatches = computed(() => themeFamilies.map(item => {
  const color = item.modes[draft.value.mode].primitive.color.brand as Record<string, string>
  const dark = draft.value.mode === 'dark' && darkSkinOptions.find(skin => skin.family === item.id)
  return { id: item.id, label: dark ? dark.label : item.label, primary: color[500] }
}))
</script>

<template>
  <div class="studio-fields">
    <fieldset class="studio-fieldset">
      <legend class="studio-label">主题家族</legend>
      <div class="studio-families">
        <YButton v-for="item in swatches" :key="item.id" class="studio-family"
          variant="secondary" :data-studio-family="item.id" :aria-pressed="draft.family === item.id"
          @click="studio.setSelection({ family: item.id })">
          <span class="studio-dot" :style="{ backgroundColor: item.primary }" aria-hidden="true" />
          {{ item.label }}
        </YButton>
      </div>
    </fieldset>
    <YRadioGroup label="外观模式" :model-value="draft.mode" :options="modeOptions"
      @update:model-value="studio.setSelection({ mode: $event as YokThemeDraft['mode'] })" />
    <YColorPicker label="品牌主色" :model-value="variables['--yok-semantic-action-primary-default']"
      @update:model-value="studio.setOverride('semantic.action.primary.default', $event || undefined)" />
    <YSelect label="控件密度" :model-value="draft.density" :options="densityOptions"
      @update:model-value="studio.setSelection({ density: $event as YokThemeDraft['density'] })" />
    <YSelect label="界面字体" :model-value="draft.font" :options="fontOptions"
      @update:model-value="studio.setSelection({ font: $event as YokThemeDraft['font'] })" />
    <YRadioGroup label="交互动效" :model-value="draft.motion" :options="motionOptions"
      @update:model-value="studio.setSelection({ motion: $event as YokThemeDraft['motion'] })" />
    <details ref="advanced" class="studio-details">
      <summary class="studio-summary">高级令牌</summary>
      <div ref="tokenEditor" class="studio-fields studio-details__body">
        <YSelect label="令牌路径" filterable :model-value="path" :options="paths"
          @update:model-value="path = String($event)" />
        <p class="studio-note">当前来源：{{ hasOverride ? '草稿覆盖' : '家族预设与当前选项' }}</p>
        <YInput label="令牌值" v-model="editValue" />
        <div class="studio-actions">
          <YButton size="sm" @click="studio.setOverride(path, editValue)">应用值</YButton>
          <YButton size="sm" variant="secondary" @click="studio.setOverride(path, undefined)">还原令牌</YButton>
        </div>
      </div>
    </details>
    <p v-for="issue in studio.issues.value" :key="issue.path" role="alert" class="studio-error">
      {{ issue.path }} · {{ issue.message }}
    </p>
  </div>
</template>
