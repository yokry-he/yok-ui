<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
import { components } from '../data/componentRegistry'

interface TocLink {
  label: string
  href: string
  meta?: string
  nested?: boolean
}

const route = useRoute()
const renderedHeadingLinks = ref<TocLink[]>([])
const activeHref = ref('')
let headingObserver: MutationObserver | null = null
let headingFrame = 0
let scrollFrame = 0
let trackedHeadings: HTMLElement[] = []

// 目录只需要识别组件路由。完整的质量报告会读取全部示例和源码。
const componentPaths = new Set(components.map(item => item.docs).filter(path => path.startsWith('/components/')))
const shouldShow = computed(() => componentPaths.has(route.path.replace(/\.html$/, '')))
const sectionTocLinks = computed(() => renderedHeadingLinks.value)
const hasSectionTocLinks = computed(() => sectionTocLinks.value.length > 0)

function getRenderedDocRoot() {
  if (typeof document === 'undefined') {
    return null
  }

  return document.querySelector<HTMLElement>('.VPDoc .content-container .vp-doc')
    ?? document.querySelector<HTMLElement>('.vp-doc')
}

function getDirectDocHeadings(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('h2[id], h3[id]'))
    .filter((element): element is HTMLElement => {
      const tagName = element.tagName.toLowerCase()

      return Boolean(element.id)
        && (tagName === 'h2' || tagName === 'h3')
        && !element.closest('.doc-demo')
        && !element.closest('.live-example-runner')
    })
}

function getHeadingLabel(heading: HTMLElement) {
  return heading.textContent?.replace(/\s+/g, ' ').replace(/#$/, '').trim() ?? ''
}

function collectRenderedHeadings() {
  const root = getRenderedDocRoot()
  trackedHeadings = root ? getDirectDocHeadings(root) : []

  renderedHeadingLinks.value = root
    ? trackedHeadings
      .map((heading) => ({
        label: getHeadingLabel(heading),
        href: `#${heading.id}`,
        nested: heading.tagName.toLowerCase() === 'h3'
      }))
      .filter((link) => link.label)
    : []
  updateActiveHeading()
}

function updateActiveHeading() {
  if (!trackedHeadings.length) {
    activeHref.value = ''
    return
  }

  const stickyOffset = 144
  let activeHeading = trackedHeadings[0]

  for (const heading of trackedHeadings) {
    if (heading.getBoundingClientRect().top > stickyOffset) {
      break
    }

    activeHeading = heading
  }

  activeHref.value = `#${activeHeading.id}`
}

function scheduleActiveHeadingUpdate() {
  if (typeof window === 'undefined' || scrollFrame) {
    return
  }

  scrollFrame = window.requestAnimationFrame(() => {
    scrollFrame = 0
    updateActiveHeading()
  })
}

function scheduleHeadingCollection() {
  if (typeof window === 'undefined') {
    return
  }

  if (headingFrame) {
    window.cancelAnimationFrame(headingFrame)
  }

  headingFrame = window.requestAnimationFrame(() => {
    headingFrame = 0
    collectRenderedHeadings()
    observeRenderedHeadings()
  })
}

function observeRenderedHeadings() {
  if (typeof MutationObserver === 'undefined') {
    return
  }

  const root = getRenderedDocRoot()

  headingObserver?.disconnect()
  headingObserver = null

  if (!root) {
    return
  }

  headingObserver = new MutationObserver(() => {
    collectRenderedHeadings()
  })
  headingObserver.observe(root, {
    childList: true,
    subtree: true
  })
}

onMounted(async () => {
  window.addEventListener('scroll', scheduleActiveHeadingUpdate, { passive: true })
  window.addEventListener('resize', scheduleActiveHeadingUpdate, { passive: true })
  await nextTick()
  scheduleHeadingCollection()
})

watch(() => route.path, async () => {
  renderedHeadingLinks.value = []
  activeHref.value = ''
  trackedHeadings = []
  await nextTick()
  scheduleHeadingCollection()
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', scheduleActiveHeadingUpdate)
    window.removeEventListener('resize', scheduleActiveHeadingUpdate)
  }

  headingObserver?.disconnect()
  headingObserver = null

  if (headingFrame && typeof window !== 'undefined') {
    window.cancelAnimationFrame(headingFrame)
  }

  if (scrollFrame && typeof window !== 'undefined') {
    window.cancelAnimationFrame(scrollFrame)
  }
})
</script>

<template>
  <nav v-if="shouldShow" class="component-page-toc" aria-label="Yok UI 组件页目录">
    <div class="component-page-toc__header">
      <span>本页目录</span>
    </div>

    <div v-if="hasSectionTocLinks" class="component-page-toc__group component-page-toc__group--sections">
      <a
        v-for="link in sectionTocLinks"
        :key="link.href"
        :href="link.href"
        class="component-page-toc__section-link"
        :class="{
          'component-page-toc__section-link--nested': link.nested,
          'is-active': activeHref === link.href
        }"
        :aria-current="activeHref === link.href ? 'location' : undefined"
      >
        <span>{{ link.label }}</span>
        <em v-if="link.meta">{{ link.meta }}</em>
      </a>
    </div>
  </nav>
</template>
