<script setup lang="ts">
import { ref } from 'vue'
import { YButton, YSelect } from '@yok-ui/core'
import { exportTheme, buildThemePackage } from '../../theme-studio/exportTheme'
import { MAX_DRAFT_BYTES } from '../../theme-studio/themeDraftSchema'
import { createShareLink } from '../../theme-studio/persistence'
import type { useThemeStudio } from '../../theme-studio/useThemeStudio'
const props = defineProps<{ studio: ReturnType<typeof useThemeStudio> }>()
const format = ref<'css' | 'typescript' | 'json' | 'provider' | 'diff'>('css')
const formats = [
  { value: 'css', label: 'CSS 变量' }, { value: 'typescript', label: 'TypeScript 配置' },
  { value: 'json', label: 'JSON 草稿' }, { value: 'provider', label: 'Vue Provider' },
  { value: 'diff', label: '差异补丁' }
]
const extensions = { css: 'css', typescript: 'ts', json: 'json', provider: 'vue', diff: 'json' }
const input = ref<HTMLInputElement>()
const status = ref('')
const shareUrl = ref('')
function download(blob: Blob, name: string) {
  const href = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = href
  a.download = name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(href), 1000)
}
async function save(asPackage = false) {
  status.value = ''
  try {
    if (asPackage) {
      const result = await buildThemePackage(props.studio.draft.value)
      if (!result.ok) { status.value = '请先修复审计错误。'; return }
      download(result.blob, result.filename)
    } else {
      const source = exportTheme(props.studio.draft.value, format.value)
      download(new Blob([source], { type: 'text/plain;charset=UTF-8' }), 'yok-theme.' + extensions[format.value])
    }
    status.value = '已生成下载文件。'
  } catch (error) { status.value = error instanceof Error ? error.message : '导出失败。' }
}
async function share() {
  shareUrl.value = ''
  let result: Awaited<ReturnType<typeof createShareLink>>
  try { result = await createShareLink(props.studio.draft.value, window.location.href) }
  catch (error) { status.value = error instanceof Error ? error.message : '无法生成分享链接。'; return }
  if (result.kind !== 'url') { status.value = '草稿超过链接长度，请导出 JSON 文件。'; shareUrl.value = ''; return }
  shareUrl.value = result.url
  try { await navigator.clipboard.writeText(result.url); status.value = '分享链接已复制。' }
  catch { status.value = '请选择并复制下方链接。' }
}
async function importFile() {
  const file = input.value?.files?.[0]
  if (!file) return
  try {
    if (file.size > MAX_DRAFT_BYTES) { status.value = '请选择小于 128 KiB 的 JSON 草稿。'; return }
    const result = props.studio.importDraft(await file.text())
    status.value = result.ok
      ? ['已导入草稿。', ...(result.draft.warnings ?? [])].join(' ')
      : result.issues.map(item => item.path + ' ' + item.message).join('、')
  } catch { status.value = '读取草稿失败，请重新选择文件。' }
  finally { if (input.value) input.value.value = '' }
}
</script>

<template>
  <div class="studio-fields">
    <YSelect label="导出格式" :model-value="format" :options="formats" @update:model-value="format = $event as typeof format" />
    <YButton :disabled="format !== 'json' && (studio.pending.value || !!studio.issues.value.length)" @click="save()">下载文件</YButton>
    <YButton variant="secondary" :disabled="studio.pending.value || !!studio.issues.value.length || !studio.audit.value.canPackage" @click="save(true)">下载 npm 主题包</YButton>
    <div class="studio-actions">
      <YButton variant="secondary" size="sm" @click="share">分享草稿</YButton>
      <YButton variant="secondary" size="sm" @click="input?.click()">导入 JSON</YButton>
      <input ref="input" type="file" accept=".json,application/json" hidden @change="importFile">
    </div>
    <input v-if="shareUrl" aria-label="草稿分享链接" class="studio-share-url" readonly :value="shareUrl" @focus="($event.target as HTMLInputElement).select()">
    <p v-if="status" role="status" class="studio-note">{{ status }}</p>
  </div>
</template>
