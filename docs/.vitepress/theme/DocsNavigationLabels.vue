<script setup lang="ts">
import { nextTick, onMounted, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()
const navigationLabels = {
  '#main-nav-aria-label': '主导航',
  '#sidebar-aria-label': '侧边栏导航',
  '#doc-footer-aria-label': '翻页导航'
} as const
const ariaLabelTranslations = {
  'mobile navigation': '移动端导航',
  'extra navigation': '更多导航',
  'toggle section': '展开或收起分组'
} as const

function localizeNavigationLabels() {
  Object.entries(navigationLabels).forEach(([selector, label]) => {
    const element = document.querySelector(selector)

    if (element) {
      element.textContent = label
    }
  })

  Object.entries(ariaLabelTranslations).forEach(([source, target]) => {
    document.querySelectorAll(`[aria-label="${source}"]`).forEach((element) => {
      element.setAttribute('aria-label', target)
    })
  })

  document.querySelectorAll<HTMLElement>('.header-anchor[aria-label^="Permalink to"]')
    .forEach((anchor) => {
      const heading = anchor.closest('h1, h2, h3, h4, h5, h6')
      const headingText = heading?.textContent?.replace(anchor.textContent ?? '', '').trim()

      if (headingText) {
        anchor.setAttribute('aria-label', `链接到“${headingText}”`)
      }
    })
}

onMounted(localizeNavigationLabels)

watch(
  () => route.path,
  async () => {
    await nextTick()
    localizeNavigationLabels()
  }
)
</script>

<template><span hidden aria-hidden="true" /></template>
