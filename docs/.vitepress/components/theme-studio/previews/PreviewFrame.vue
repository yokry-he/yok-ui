<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useElementSize } from '@vueuse/core'
import { YConfigProvider } from '@yok-ui/core'
import type { ThemeStudioPreviewContent, ThemeStudioPreviewId } from '../../../theme-studio/previewRegistry'
import { previewLanguage } from './previewContent'

const props = defineProps<{ scene: ThemeStudioPreviewId; content?: ThemeStudioPreviewContent }>()
const frame = ref<HTMLElement>()
const canvas = ref<HTMLElement>()
onMounted(() => {
  canvas.value = frame.value?.closest<HTMLElement>('.studio-canvas') ?? frame.value
})

const { width: canvasWidth } = useElementSize(canvas)
const { width: frameWidth } = useElementSize(frame)
const floatingStyle = computed(() => {
  const visibleWidth = Math.min(canvasWidth.value, frameWidth.value)
  if (!visibleWidth) return
  const zoom = props.content === 'large-text' ? 2 : 1
  // 画布可比所模拟的设备窄。将可见区宽度折算成浮层自己的 CSS 像素，
  // 两侧各留出定位中间件使用的 8px 安全距离。
  return { '--yok-floating-viewport-inline-size': Math.max(1, visibleWidth / zoom - 16) + 'px' }
})
</script>

<template>
  <section ref="frame" class="studio-preview-frame" :data-testid="`preview-${scene}`" :lang="previewLanguage(content)" :data-text-scale="content === 'large-text' ? '200' : '100'">
    <slot name="toolbar" />
    <!-- 内容与弹层共用缩放坐标，工具栏的弹层留在外层 Provider。 -->
    <YConfigProvider class="studio-preview-frame__page" :style="floatingStyle"><slot /></YConfigProvider>
  </section>
</template>

<style>
.studio-preview-frame {
  container-type: inline-size;
  min-inline-size: 0;
  color: var(--yok-semantic-text-primary, var(--yok-color-text));
  background: var(--yok-semantic-page-background, var(--yok-color-surface));
  font-family: var(--yok-font-family);
  --preview-line: var(--yok-semantic-border-default, var(--yok-color-border));
  --preview-muted: var(--yok-semantic-text-muted, var(--yok-color-textMuted));
  --preview-paper: var(--yok-semantic-surface-raised, var(--yok-color-surface));
  --preview-accent: var(--yok-semantic-action-primary-default, var(--yok-color-primary));
}
.studio-preview-frame__page {
  min-inline-size: 0;
  overflow-wrap: anywhere;
  /* 两种字号均使用画布坐标，定位库会计算滚动、缩放和边界翻转。 */
  contain: layout;
}
.studio-preview-frame[data-text-scale='200'] .studio-preview-frame__page { zoom: 2; }
.preview-stack { display: grid; gap: 1rem; min-width: 0; }
.preview-row { display: flex; align-items: center; flex-wrap: wrap; gap: .65rem; }
.preview-frame-toolbar { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,10rem),1fr)); gap: .6rem; padding: .8rem 1rem; border-bottom: 1px solid var(--preview-line); background: var(--preview-paper); }
.preview-code { display: block; margin: 0; padding: .8rem; overflow-x: auto; border-radius: var(--yok-radius-sm); background: var(--yok-semantic-code-background,var(--yok-color-surfaceMuted)); color: var(--yok-semantic-code-text,var(--yok-color-text)); font: .85rem/1.55 ui-monospace, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
