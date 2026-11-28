<script setup lang="ts">
import { onErrorCaptured, ref } from 'vue'
import { YButton } from '@yok-ui/core'

const failed = ref(false)
onErrorCaptured(() => {
  failed.value = true
  return false
})
</script>

<template>
  <div v-if="failed" class="studio-fields" role="alert">
    此场景暂时无法预览，草稿仍可在配置面板中编辑。
    <YButton size="sm" @click="failed = false">重新加载预览</YButton>
  </div>
  <slot v-else />
</template>
