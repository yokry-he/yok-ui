<script setup lang="ts">
import { computed, ref } from 'vue'
import { YButton, YTag } from '@yok-ui/core'
import type { ThemeStudioPreviewProps } from '../../../theme-studio/previewRegistry'
import { previewCopy } from './previewContent'
import PreviewFrame from './PreviewFrame.vue'

const props = defineProps<ThemeStudioPreviewProps>()
const copy = computed(() => previewCopy(props.content))
const showInstall = ref(false)
const showNotes = ref(false)
</script>

<template>
  <PreviewFrame scene="home" :content="content">
    <header class="field-site-nav">
      <strong class="field-site-name">{{ copy.brand }}</strong>
      <nav class="preview-row" :aria-label="copy.guide">
        <a class="field-site-link" href="/guide/introduction" target="_blank" rel="noopener">{{ copy.guide }}</a>
      </nav>
    </header>
    <div class="field-site-hero">
      <div class="preview-stack">
        <h2 class="field-site-headline">{{ copy.headline }}</h2>
        <p class="field-site-summary">{{ copy.description }}</p>
        <div class="preview-row">
          <YButton variant="primary" :aria-expanded="showNotes" @click="showNotes = !showNotes">{{ copy.explore }}</YButton>
          <YButton variant="secondary" data-testid="home-install" :aria-expanded="showInstall" @click="showInstall = !showInstall">{{ copy.install }}</YButton>
        </div>
        <pre v-if="showInstall" class="preview-code" data-testid="home-install-command"><code>pnpm add @yok-ui/core @yok-ui/themes</code></pre>
      </div>
      <article v-if="showNotes" class="field-note-card">
        <YTag tone="success">{{ copy.published }}</YTag>
        <h3 class="field-site-subtitle">{{ copy.note }}</h3>
        <p class="field-site-summary">{{ copy.author }}</p>
      </article>
    </div>
    <div class="field-site-features">
      <article v-for="section in [[copy.summary,copy.summaryText],[copy.share,copy.shareText]]" :key="section[0]" class="field-feature">
        <h3 class="field-site-subtitle">{{ section[0] }}</h3>
        <p class="field-site-summary">{{ section[1] }}</p>
      </article>
    </div>
    <footer class="field-site-nav field-site-footer"><span>{{ copy.brand }}</span><span>Yok UI</span></footer>
  </PreviewFrame>
</template>

<style scoped>
.field-site-nav { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: .75rem; padding: .85rem clamp(1rem,5cqi,2.5rem); border-bottom: 1px solid var(--preview-line); }
.field-site-name { font-size: 1.04em; letter-spacing: .035em; }
.field-site-link { color: var(--preview-accent); text-decoration: underline; text-underline-offset: .18em; }
.field-site-hero { display: grid; gap: 1.2rem; padding: clamp(1.6rem,7cqi,4rem) clamp(1rem,5cqi,2.5rem); background: var(--yok-semantic-surface-muted,var(--yok-color-surfaceMuted)); }
.field-site-headline { max-width: 19em; margin: 0; padding: 0; border: 0; font-size: clamp(1.55rem,6.8cqi,3.6rem); font-weight: 650; line-height: 1.15; text-wrap: balance; }
.field-site-summary { margin: 0; color: var(--preview-muted); line-height: 1.65; }
.field-site-features { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,13rem),1fr)); gap: 1.1rem; padding: 1.4rem clamp(1rem,5cqi,2.5rem); }
.field-feature { border-inline-start: 3px solid var(--preview-accent); padding-inline-start: .9rem; }
.field-site-subtitle { margin: 0 0 .35rem; font: 650 1.08em/1.4 var(--yok-font-family); }
.field-note-card { display: grid; justify-items: start; gap: .4rem; padding: 1rem; border: 1px solid var(--preview-line); border-radius: var(--yok-radius-md); background: var(--preview-paper); }
.field-site-footer { border-top: 1px solid var(--preview-line); border-bottom: 0; color: var(--preview-muted); font-size: .82em; }
</style>
