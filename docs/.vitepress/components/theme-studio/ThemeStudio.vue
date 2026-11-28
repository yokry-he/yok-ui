<script setup lang="ts">
import { computed, nextTick, onMounted, onScopeDispose, ref, watch, type CSSProperties } from 'vue'
import { useElementSize, useStorage } from '@vueuse/core'
import { YButton, YConfigProvider, YDrawer, YInputNumber, YSelect } from '@yok-ui/core'
import { getThemeFamily, type YokThemeDraft } from '@yok-ui/themes'
import { useThemeStudio } from '../../theme-studio/useThemeStudio'
import { listenToDraftChanges, loadLocalDraft, readShareLink, saveLocalDraft } from '../../theme-studio/persistence'
import { themeStudioPreviews, type ThemeStudioPreviewContent } from '../../theme-studio/previewRegistry'
import StudioPreviewBoundary from './StudioPreviewBoundary.vue'
import ThemeStudioControls from './ThemeStudioControls.vue'
import ThemeStudioAudit from './ThemeStudioAudit.vue'
import ThemeStudioExport from './ThemeStudioExport.vue'
import '../../theme-studio/theme-studio.css'

const studio = useThemeStudio()
const { draft, previewDraft, pending, canUndo, canRedo } = studio
const drawer = ref<'controls' | 'audit' | null>(null)
const scene = ref('home')
const device = ref('fluid')
const customWidth = ref(580)
const content = ref<ThemeStudioPreviewContent>('zh-CN')
const auditTarget = ref<{ component: string; state: string; requestId: number } | null>(null)
const activeToken = ref('')
const status = ref('')
const previewPane = ref<HTMLElement>()
const selectedPreview = computed(() => themeStudioPreviews.find(p => p.id === scene.value) ?? themeStudioPreviews[0])
const devices = [
  { label: '自适应', value: 'fluid' }, { label: '桌面', value: 'desktop' },
  { label: '平板', value: 'tablet' }, { label: '手机', value: 'phone' }, { label: '自定义', value: 'custom' }
]
const contents = [
  { label: '中文', value: 'zh-CN' }, { label: 'English', value: 'en-US' },
  { label: '日本語', value: 'ja-JP' }, { label: '长文本', value: 'long-text' },
  { label: '200% 字号', value: 'large-text' }
]
const previewWidth = computed(() => ({ desktop: 1024, tablet: 768, phone: 390, custom: customWidth.value })[device.value])
const left = useStorage('yok-ui:studio:left-width', 248, undefined, { initOnMounted: true })
const right = useStorage('yok-ui:studio:right-width', 264, undefined, { initOnMounted: true })
const limits = { left: [240, 360], right: [260, 380] } as const
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const grid = ref<HTMLElement>()
const { width: measuredWidth } = useElementSize(grid)
const usableWidth = computed(() => Math.max(980, (measuredWidth.value || 1480) - 24))
// 调窄浏览器后保留预览至少 480px，并记住用户在宽屏上设置的栏宽。
const leftWidth = computed(() => clamp(Number(left.value) || 248, 240, Math.min(360, usableWidth.value - 740)))
const rightWidth = computed(() => clamp(Number(right.value) || 264, 260, Math.min(380, usableWidth.value - leftWidth.value - 480)))
const layout = computed(() => ({
  '--studio-left': leftWidth.value + 'px', '--studio-right': rightWidth.value + 'px'
}) as CSSProperties)
type Side = keyof typeof limits
function resize(side: Side, width: number) {
  const otherWidth = side === 'left' ? rightWidth.value : leftWidth.value
  const max = Math.max(limits[side][0], usableWidth.value - otherWidth - 480)
  const target = side === 'left' ? left : right
  target.value = clamp(width, limits[side][0], Math.min(limits[side][1], max))
}
let endDrag: (() => void) | undefined
function startResize(event: PointerEvent, side: Side) {
  if (event.button !== 0) return
  endDrag?.()
  const origin = event.clientX
  const start = side === 'left' ? leftWidth.value : rightWidth.value
  const target = event.currentTarget as HTMLElement
  target.setPointerCapture(event.pointerId)
  const move = (e: PointerEvent) => resize(side, start + (e.clientX - origin) * (side === 'left' ? 1 : -1))
  endDrag = () => {
    target.removeEventListener('pointermove', move)
    target.removeEventListener('lostpointercapture', stop)
    endDrag = undefined
  }
  const stop = () => endDrag?.()
  target.addEventListener('pointermove', move)
  target.addEventListener('lostpointercapture', stop)
}
function keyResize(event: KeyboardEvent, side: Side) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const from = side === 'left' ? leftWidth.value : rightWidth.value
  const delta = (event.key === 'ArrowRight' ? 16 : -16) * (side === 'left' ? 1 : -1)
  resize(side, event.key === 'Home' ? limits[side][0] : event.key === 'End' ? limits[side][1] : from + delta)
}
async function locate(issue: typeof studio.audit.value.issues[number]) {
  drawer.value = null
  scene.value = issue.previewId
  activeToken.value = ''
  await nextTick()
  activeToken.value = issue.tokenPath
  auditTarget.value = { component: issue.componentId, state: issue.stateId, requestId: (auditTarget.value?.requestId ?? 0) + 1 }
  previewPane.value?.scrollIntoView?.({ block: 'nearest' })
}

let disposeSync: (() => void) | undefined
let mounted = false
onMounted(async () => {
  mounted = true
  let storage: Storage | undefined
  try { storage = window.localStorage } catch { status.value = '浏览器存储不可用，草稿仍可导出。' }
  const local = storage && loadLocalDraft(storage)
  let saved = local?.draft
  if (local?.message) status.value = local.message
  if (new URLSearchParams(location.hash.slice(1)).has('theme')) {
    const result = await readShareLink(location.href)
    if (!mounted) return
    if (result.ok) { saved = result.draft; status.value = '正在预览分享的草稿。' }
    else status.value = result.issues.map(issue => issue.message).join('、')
  }
  if (saved) studio.importDraft(saved)
  if (!storage || local?.status === 'unavailable') return
  let last = JSON.stringify(draft.value)
  function persist(value: YokThemeDraft) {
    const next = JSON.stringify(value)
    if (last === next) return
    const result = saveLocalDraft(storage!, value)
    if (result.ok) last = next
    else status.value = result.message ?? '本地保存失败，请导出草稿。'
  }
  const stopWatch = watch(previewDraft, persist)
  // 快速换页或刷新时，最后一次有效编辑可能还在等待防抖编译。
  const flush = () => persist(draft.value)
  window.addEventListener('pagehide', flush)
  const stopTabs = listenToDraftChanges(window, (value: YokThemeDraft) => {
    if (last === JSON.stringify(value)) return
    last = JSON.stringify(value)
    studio.importDraft(value)
  })
  disposeSync = () => {
    flush()
    stopWatch()
    stopTabs()
    window.removeEventListener('pagehide', flush)
  }
})
onScopeDispose(() => { mounted = false; disposeSync?.(); endDrag?.() })
</script>

<template>
  <section class="theme-studio" :style="layout" aria-labelledby="studio-heading">
    <header class="studio-header">
      <div>
        <div id="studio-heading" class="studio-title"><slot><h1 class="studio-title-text">主题工作台</h1></slot></div>
        <p class="studio-subtitle">在真实组件上调试皮肤，检查可读性并导出到项目。</p>
      </div>
      <div class="studio-actions" aria-label="编辑历史">
        <YButton size="sm" variant="secondary" data-studio-undo :disabled="!canUndo" @click="studio.undo">撤销</YButton>
        <YButton size="sm" variant="secondary" :disabled="!canRedo" @click="studio.redo">重做</YButton>
        <YButton size="sm" variant="secondary" :disabled="!studio.isDirty.value" @click="studio.reset">恢复预设</YButton>
      </div>
    </header>
    <p v-if="status" class="studio-note" role="status">{{ status }}</p>
    <div class="studio-mobile-tools">
      <YButton variant="secondary" aria-controls="studio-controls-drawer" :aria-expanded="drawer === 'controls'" @click="drawer = 'controls'">主题配置</YButton>
      <YButton variant="secondary" aria-controls="studio-audit-drawer" :aria-expanded="drawer === 'audit'" @click="drawer = 'audit'">审计与导出</YButton>
    </div>
    <div ref="grid" class="studio-grid">
      <aside class="studio-side studio-side--controls" aria-label="主题配置">
        <h2 class="studio-heading">主题配置</h2>
        <ThemeStudioControls :studio="studio" :token="activeToken" />
      </aside>
      <div class="studio-divider" role="separator" aria-label="配置栏宽度" aria-orientation="vertical" tabindex="0"
        :aria-valuenow="leftWidth" :aria-valuemin="240" :aria-valuemax="360"
        @pointerdown="startResize($event, 'left')" @keydown="keyResize($event, 'left')" />
      <section ref="previewPane" class="studio-preview" aria-label="实时预览">
        <div class="studio-preview__title">
          <h2 class="studio-heading">实时预览</h2>
          <span class="studio-note" role="status">{{ pending ? '正在更新…' : getThemeFamily(previewDraft.family).label }}</span>
        </div>
        <div class="studio-scenes" aria-label="预览场景">
          <YButton v-for="option in themeStudioPreviews" :key="option.id" size="sm" variant="secondary"
            :aria-pressed="scene === option.id" :data-scene="option.id" @click="scene = option.id">{{ option.label }}</YButton>
        </div>
        <div class="studio-device-tools">
          <YSelect label="设备宽度" :model-value="device" :options="devices" @update:model-value="device = String($event)" />
          <YSelect v-if="scene !== 'resources'" label="内容样本" :model-value="content" :options="contents" @update:model-value="content = $event as ThemeStudioPreviewContent" />
          <YInputNumber v-if="device === 'custom'" label="宽度（px）" :model-value="customWidth" :min="280" :max="1600"
            @update:model-value="customWidth = clamp(Number($event) || 580, 280, 1600)" />
        </div>
        <div class="studio-canvas" tabindex="0" aria-label="预览画布，可横向滚动">
          <YConfigProvider data-studio-preview class="studio-page"
            :locale="content === 'en-US' || content === 'ja-JP' ? content : 'zh-CN'"
            :style="{ width: previewWidth ? previewWidth + 'px' : '100%' }"
            :theme-family="previewDraft.family" :theme-mode="previewDraft.mode"
            :theme-density="previewDraft.density" :theme-font="previewDraft.font"
            :theme-motion="previewDraft.motion" :theme-overrides="previewDraft.overrides">
            <StudioPreviewBoundary :key="scene">
              <component :is="selectedPreview.component" :content="content" :audit-target="auditTarget" />
            </StudioPreviewBoundary>
          </YConfigProvider>
        </div>
      </section>
      <div class="studio-divider" role="separator" aria-label="审计栏宽度" aria-orientation="vertical" tabindex="0"
        :aria-valuenow="rightWidth" :aria-valuemin="260" :aria-valuemax="380"
        @pointerdown="startResize($event, 'right')" @keydown="keyResize($event, 'right')" />
      <aside class="studio-side studio-side--audit" aria-label="质量审计">
        <h2 class="studio-heading">质量审计</h2>
        <ThemeStudioAudit :studio="studio" @locate="locate" />
        <h2 class="studio-heading studio-heading--separate">导出与分享</h2>
        <ThemeStudioExport :studio="studio" />
      </aside>
    </div>
    <YDrawer id="studio-controls-drawer" title="主题配置" placement="bottom" :open="drawer === 'controls'" @close="drawer = null">
      <ThemeStudioControls :studio="studio" :token="activeToken" />
    </YDrawer>
    <YDrawer id="studio-audit-drawer" title="审计与导出" placement="bottom" :open="drawer === 'audit'" @close="drawer = null">
      <ThemeStudioAudit :studio="studio" @locate="locate" />
      <h2 class="studio-heading studio-heading--separate">导出与分享</h2>
      <ThemeStudioExport :studio="studio" />
    </YDrawer>
  </section>
</template>
