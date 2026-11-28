<script setup lang="ts">
import FoundationScene from './FoundationScene.vue'
import GradientStylePicker from './GradientStylePicker.vue'
import { computed, ref, watch } from 'vue'
import { useYokPreferences, YButton, YColorPicker, YConfigProvider, YInput, YRadioGroup, YSelect } from '@yok-ui/core'
import { createGradientTheme, gradientStyles, type GradientStyle, darkSkinOptions, getThemeFamily, lightSkinIds, type DarkSkinId, type LightSkinId } from '@yok-ui/themes'

const mode = ref<'light' | 'dark'>('light')
const light = ref<LightSkinId | 'custom'>('sea-salt')
const dark = ref<DarkSkinId | 'custom'>('aurora')
const seed = ref('#A78BFA')
const style = ref<GradientStyle>('prism')
const custom = computed(() => (mode.value === 'dark' ? dark.value : light.value) === 'custom')
const active = computed(() => custom.value ? createGradientTheme(seed.value, style.value, mode.value) : undefined)
const preferences = useYokPreferences()
const themeName = ref('')
const saveError = ref('')
const saveNotice = ref('')
function saveTheme() {
  saveError.value = preferences.saveGradient({ name: themeName.value, seed: seed.value, mode: mode.value, style: style.value }) ?? ''
  saveNotice.value = saveError.value ? '' : '已保存，可在全局「外观设置 → 我的主题」中使用。'
}
watch(() => preferences.savedGradients.value.find(item => item.name === preferences.activeGradient.value), (item, previous) => {
  if (!item && previous && !preferences.savedGradients.value.some(saved => saved.name === previous.name)) {
    mode.value = previous.mode
    const family = gradientStyles.find(style => style.id === previous.style)!.family
    if (previous.mode === 'light') light.value = family
    else dark.value = family
  }
  if (!item) return
  mode.value = item.mode
  if (item.mode === 'light') light.value = 'custom'
  else dark.value = 'custom'
  seed.value = item.seed
  style.value = item.style
  themeName.value = item.name
}, { immediate: true })
watch([themeName, seed, style, mode], () => { saveError.value = ''; saveNotice.value = '' })
function download() {
  if (!active.value) return
  const url = URL.createObjectURL(new Blob([JSON.stringify(active.value, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'yok-' + style.value + '-' + seed.value.slice(1) + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const modes = [{ label: '浅色', value: 'light' }, { label: '暗色', value: 'dark' }]
const lightOptions = lightSkinIds.map(value => ({ value, label: getThemeFamily(value).label }))
const darkOptions = darkSkinOptions.map(({ family: value, label }) => ({ value, label }))
const skins = computed(() => [{ value: 'custom', label: '自定义渐变' }, ...(mode.value === 'light' ? lightOptions : darkOptions)])
const skin = computed(() => mode.value === 'light' ? light.value : dark.value)
function selectSkin(value: string | string[]) {
  if (mode.value === 'light') light.value = value === 'custom' ? value : lightOptions.find(item => item.value === value)?.value ?? light.value
  else dark.value = value === 'custom' ? value : darkOptions.find(item => item.value === value)?.value ?? dark.value
}
</script>

<template>
  <YConfigProvider class="foundation vp-raw" locale="zh-CN" :theme-family="active?.family ?? (skin === 'custom' ? 'glacier' : skin)" :theme-overrides="active?.overrides ?? (preferences.activeGradient.value && skin !== 'custom' ? getThemeFamily(skin).modes[mode] : undefined)" :theme-mode="mode">
    <main class="foundation-layout">
      <header class="foundation-head">
        <div class="foundation-title"><slot /></div>
        <div class="foundation-actions">
          <YRadioGroup label="预览模式" :model-value="mode" :options="modes" @update:model-value="mode = $event === 'dark' ? 'dark' : 'light'" />
          <YSelect label="预览皮肤" :model-value="skin" :options="skins" @update:model-value="selectSkin" />
        </div>
      </header>
      <section v-if="custom" class="foundation-panel">
        <div class="gradient-tools">
          <YColorPicker v-model="seed" label="主题色" :show-value="false" :clearable="false" />
          <YButton variant="secondary" @click="download">导出当前主题</YButton>
        </div>
        <GradientStylePicker v-model="style" :mode="mode" :seed="seed" />
        <form class="gradient-save" @submit.prevent="saveTheme">
          <YInput v-model="themeName" label="主题名称" :maxlength="64" :error="saveError" />
          <YButton native-type="submit" variant="primary">保存主题</YButton>
        </form>
        <p v-if="saveNotice" role="status">{{ saveNotice }}</p>
      </section>
      <FoundationScene project-input-id="foundation-name" />
    </main>
  </YConfigProvider>
</template>

<style scoped>
.foundation { --yok-table-min-width: 0; background-color: var(--yok-semantic-page-background); background-image: var(--yok-semantic-page-image, none); min-height: 80vh; }
.foundation[data-yok-theme-family="pearl"][data-yok-theme-mode="dark"] {
  background-image: radial-gradient(ellipse at 90% 0%, color-mix(in srgb, var(--yok-color-primary) 17%, transparent), transparent 55%);
}
@supports (background-clip: text) {
  .foundation[data-yok-theme-family="pearl"][data-yok-theme-mode="dark"] .foundation-title {
    background: linear-gradient(100deg, var(--yok-color-text) 25%, var(--yok-semantic-focus-ring-color) 65%, var(--yok-primitive-color-accent-blue));
    background-clip: text;
    color: transparent;
  }
}
@media (forced-colors: active) {
  .foundation[data-yok-theme-family="pearl"][data-yok-theme-mode="dark"] .foundation-title { color: CanvasText; }
}
.foundation-layout { max-width: 56rem; margin: auto; padding: clamp(1rem, 4vw, 3rem); display: grid; gap: 1.25rem; }
.foundation-head, .foundation-actions { display: flex; align-items: center; gap: .75rem; flex-wrap: wrap; }
.foundation-head { justify-content: space-between; }
.foundation-title :deep([id="项目设置"]) { font-size: clamp(1.6rem, 3vw, 2.25rem); font-weight: 650; }
.foundation-panel { min-width: 0; border: 1px solid var(--yok-color-border); background-color: var(--yok-color-surface); background-image: var(--yok-semantic-surface-image, none); padding: clamp(.85rem, 3vw, 1.75rem); border-radius: var(--yok-radius-lg); }
.gradient-save { display:flex; gap:.75rem; align-items:end; flex-wrap:wrap; margin-top:1rem; }
.gradient-tools { display:flex; align-items:end; justify-content:space-between; gap:1rem; flex-wrap:wrap; }
</style>
