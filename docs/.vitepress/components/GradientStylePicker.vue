<script setup lang="ts">
import { computed } from 'vue'
import { YConfigProvider } from '@yok-ui/core'
import { createGradientTheme, gradientStyles, lightGradientStyles, type GradientStyle } from '@yok-ui/themes'

const props = defineProps<{ seed: string; mode: 'light' | 'dark'; modelValue: GradientStyle }>()
const emit = defineEmits<{ 'update:modelValue': [style: GradientStyle] }>()
const variants = computed(() => (props.mode === 'light' ? lightGradientStyles : gradientStyles)
  .map(item => ({ ...item, theme: createGradientTheme(props.seed, item.id, props.mode) })))
</script>

<template>
  <div class="gradient-options" aria-label="渐变风格" role="group">
    <YConfigProvider v-for="item in variants" :key="item.id" :theme-mode="mode" :theme-family="item.family" :theme-overrides="item.theme.overrides">
      <button type="button" class="gradient-card" :aria-pressed="modelValue === item.id" @click="emit('update:modelValue', item.id)">
        <span class="gradient-chip">{{ modelValue === item.id ? '✓ 已选' : '选择' }}</span>
        <strong>{{ item.label }}</strong><span class="gradient-detail">{{ item.detail }}</span>
      </button>
    </YConfigProvider>
  </div>
</template>

<style scoped>
.gradient-options { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%, 10rem),1fr)); gap:.75rem; margin-top:1rem; }
.gradient-card { width:100%; display:grid; justify-items:start; gap:.3rem; text-align:start; padding:1rem; color:var(--yok-color-text); background:var(--yok-semantic-surface-image) var(--yok-color-surface); border:1px solid var(--yok-color-border); border-radius:var(--yok-radius-lg); cursor:pointer; }
.gradient-card[aria-pressed=true], .gradient-card:hover { border-color:var(--yok-semantic-focus-ring-color); }
.gradient-card:focus-visible { outline:2px solid var(--yok-semantic-focus-ring-color); outline-offset:3px; }
.gradient-chip { margin-bottom:1rem; padding:.15rem .6rem; border-radius:var(--yok-radius-lg); color:var(--yok-semantic-action-primary-text); background:var(--yok-components-button-primary-image) var(--yok-semantic-action-primary-default); font-size:.8rem; }
.gradient-detail { font-size:.8rem; }
</style>
