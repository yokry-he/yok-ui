<script setup lang="ts">
import { defineAsyncComponent, nextTick, onMounted, onScopeDispose, watchEffect } from 'vue'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { useYokPreferences, YBacktop, YConfigProvider } from '@yok-ui/core'
import ComponentPageToc from '../components/ComponentPageToc.vue'
import DocsNavigationLabels from './DocsNavigationLabels.vue'
import { colors } from './firstPaintColors'
import { syncDocsDarkMode } from './docsPreferences'

const { Layout } = DefaultTheme
const AppearanceSettings = defineAsyncComponent(() => import('../components/AppearanceSettings.vue'))
const { isDark } = useData()
const preferences = useYokPreferences()
let stopPaintCache: (() => void) | undefined
let stopDarkModeSync: (() => void) | undefined

// 服务端与水合首帧使用相同预设。挂载后再恢复本地存储并跟随系统。
onMounted(async () => {
  preferences.start()
  stopDarkModeSync = syncDocsDarkMode(preferences, isDark)
  stopPaintCache = watchEffect(() => {
    const name = preferences.activeGradient.value
    const item = preferences.savedGradients.value.find(item => item.name === name)
    const cacheKey = 'yok-ui:gradient-paint:v1'
    try {
      if (!item) {
        localStorage.removeItem(cacheKey)
        return
      }
      const style = document.documentElement.style
      const values = colors.map(key => style.getPropertyValue(key).trim())
      localStorage.setItem(cacheKey, JSON.stringify({ ...item, values }))
    }
    catch { /* 色值缓存可选，实际主题从已保存的配方恢复。 */ }
  }, { flush: 'post' })
  await nextTick()
  document.getElementById('yok-docs-first-paint')?.remove()
})
onScopeDispose(() => {
  stopPaintCache?.()
  stopDarkModeSync?.()
  preferences.stop()
})
</script>

<template>
  <YConfigProvider v-bind="preferences.providerProps.value" class="docs-theme-scope" :data-gradient-theme="preferences.activeGradient.value">
    <Layout>
      <template #nav-bar-content-after>
        <AppearanceSettings />
      </template>
      <template #aside-outline-before>
        <ComponentPageToc />
      </template>
    </Layout>
    <DocsNavigationLabels />
    <YBacktop :visibility-height="420" />
  </YConfigProvider>
</template>
