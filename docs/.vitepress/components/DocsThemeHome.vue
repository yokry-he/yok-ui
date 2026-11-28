<script setup lang="ts">
import { computed } from 'vue'
import { useYokPreferences, YButton, YRadioGroup } from '@yok-ui/core'
import { getThemeFamily, themeFamilies, type YokThemeMode } from '@yok-ui/themes'

const prefs = useYokPreferences()
const current = computed(() => getThemeFamily(prefs.family.value))
const modes = [
  { label: '日间', value: 'light' }, { label: '夜间', value: 'dark' }, { label: '高对比', value: 'high-contrast' }
]
const swatches = computed(() => themeFamilies.map(family => {
  const colors = family.modes[prefs.resolvedMode.value].primitive.color
  const brand = colors.brand as Record<string, string>
  const neutral = colors.neutral as Record<string, string>
  const accent = colors.accent as Record<string, string>
  return { id: family.id, label: family.label, colors: [brand[500], accent.blue, neutral.muted] }
}))
</script>

<template>
  <div class="yok-home-intro">
    <section class="yok-home-copy">
      <p class="yok-home-kicker">Yok UI · Vue 3 组件库</p>
      <h1 class="yok-home-heading">为自己的产品<br><span class="yok-home-accent">打造界面。</span></h1>
      <p class="yok-home-lead">从表单、数据表格到完整的管理界面，用同一组组件搭配适合产品的配色、字体和交互。</p>
      <div class="yok-home-actions">
        <a class="yok-home-action yok-home-action--primary" href="/guide/installation">开始使用 <span aria-hidden="true">↗</span></a>
        <a class="yok-home-action" href="/components/">浏览组件</a>
      </div>
    </section>
    <section class="yok-home-selector" aria-labelledby="yok-home-themes">
      <header class="yok-home-selector__header">
        <h2 id="yok-home-themes" class="yok-home-selector__heading">试用主题家族</h2>
        <a class="yok-home-link" href="/resources/theme-lab">主题工作台 ↗</a>
      </header>
      <div class="yok-home-swatches">
        <YButton v-for="item in swatches" :key="item.id" class="yok-home-choice" variant="secondary"
          :data-home-family="item.id" :aria-pressed="!prefs.legacyTheme.value && prefs.family.value === item.id"
          @click="prefs.setFamily(item.id)">
          <span class="yok-home-option-content">
          <span class="yok-home-colorbar" aria-hidden="true">
            <span v-for="(color, index) in item.colors" :key="index" class="yok-home-color" :style="{ backgroundColor: color }" />
          </span>
          <span class="yok-home-family">{{ item.label }}</span>
          </span>
        </YButton>
      </div>
      <p class="yok-home-description">{{ current.description }}</p>
      <YRadioGroup label="预览模式" :model-value="prefs.resolvedMode.value" :options="modes" @update:model-value="prefs.setMode($event as YokThemeMode)" />
    </section>
  </div>
</template>

<style scoped>
.yok-home-intro { display:grid; grid-template-columns:minmax(0,1.04fr) minmax(0,1fr); gap:clamp(24px,5vw,84px); align-items:center; padding-block:clamp(32px,6vw,88px); border-bottom:1px solid var(--yok-color-border); }
.yok-home-copy { min-width:0; container-type:inline-size; }
.yok-home-kicker { margin:0 0 18px; font-size:15px; font-weight:650; color:var(--yok-color-textMuted); }
.yok-home-heading { margin:0; font-size:clamp(38px,11.5cqi,72px); line-height:1.1; font-weight:740; letter-spacing:-.04em; }
.yok-home-accent, .yok-home-link { color:var(--vp-c-brand-1); }
.yok-home-lead { max-width:32em; margin:20px 0 26px; line-height:1.85; color:var(--yok-color-textMuted); }
.yok-home-actions { display:flex; flex-wrap:wrap; gap:12px; }
.yok-home-action { display:inline-flex; align-items:center; gap:14px; padding:10px 18px; min-height:44px; border:1px solid var(--yok-color-border); border-radius:var(--yok-semantic-control-radius); font-weight:650; }
.yok-home-action--primary { background:var(--yok-color-primary); color:var(--yok-semantic-action-primary-text); border-color:var(--yok-color-primary); }
.yok-home-selector { display:grid; gap:18px; padding:clamp(18px,3vw,32px); border:1px solid var(--yok-color-border); border-radius:var(--yok-primitive-radius-card); background:var(--yok-semantic-surface-raised); box-shadow:var(--yok-shadow-soft); }
.yok-home-selector__header { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; }
.yok-home-selector__heading { margin:0; font-size:20px; font-weight:700; }
.yok-home-link { display:inline-flex; align-items:center; min-height:36px; font-weight:600; }
.yok-home-swatches { display:grid; gap:8px; grid-template-columns:repeat(2,minmax(0,1fr)); }
.yok-home-choice { display:grid; grid-template-columns:minmax(0,1fr); justify-items:stretch; min-width:0; padding:12px; text-align:start; background:var(--yok-color-surface); }
.yok-home-choice[aria-pressed="true"] { border-color:var(--yok-color-primary); box-shadow:inset 0 0 0 1px var(--yok-color-primary); }
.yok-home-option-content { display:grid; width:100%; }
.yok-home-colorbar { display:flex; height:14px; overflow:hidden; border-radius:3px; }
.yok-home-color { flex:1; }
.yok-home-family { display:block; padding-top:6px; }
.yok-home-description { margin:0; font-size:14px; line-height:1.65; color:var(--yok-color-textMuted); }
@media (max-width:800px) { .yok-home-intro { grid-template-columns:minmax(0,1fr); } }
</style>
