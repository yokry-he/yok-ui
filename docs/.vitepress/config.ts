import { defineConfig, postcssIsolateStyles } from 'vitepress'
import { createDocsFirstPaintScript } from './theme/docsFirstPaint'
import {
  componentFamilies,
  components
} from './data/componentRegistry'

export const componentSidebarGroups = componentFamilies
  .map((family) => ({
    text: `${family.title} (${components.filter((component) => component.family === family.id && component.docs.startsWith('/components/')).length})`,
    collapsed: family.id !== 'basic' && family.id !== 'form' && family.id !== 'data',
    items: Array.from(
      components
        .filter((component) => component.family === family.id && component.docs.startsWith('/components/'))
        .reduce((docsMap, component) => {
          const existing = docsMap.get(component.docs)

          docsMap.set(component.docs, {
            text: existing ? `${existing.text} / ${component.title}` : component.title,
            link: component.docs
          })

          return docsMap
        }, new Map<string, { text: string; link: string }>())
        .values()
    )
  }))
  .filter((group) => group.items.length > 0)

export const guideSidebar = [
  {
    text: '指南',
    collapsed: false,
    items: [
      { text: '概览', link: '/guide/' },
      { text: '介绍', link: '/guide/introduction' },
      { text: '安装', link: '/guide/installation' },
      { text: '主题配置', link: '/guide/theming' },
      { text: '主题工作台与 V2 迁移', link: '/guide/theme-migration-v2' },
      { text: '设计令牌 Token', link: '/guide/token-reference' },
      { text: '色彩对比度', link: '/guide/color-contrast' },
      { text: '浮层规范', link: '/guide/floating-layer' },
      { text: '组件 API 约定', link: '/guide/component-api' },
      { text: '无障碍访问', link: '/guide/accessibility' },
      { text: '路线图', link: '/guide/roadmap' }
    ]
  }
]

export const packageSidebar = [
  {
    text: '包与安装',
    collapsed: false,
    items: [
      { text: '包总览', link: '/packages/' },
      { text: '核心组件 Core', link: '/packages/core' },
      { text: '效率工具 Product', link: '/packages/product' },
      { text: '后台组件 Admin', link: '/packages/admin' },
      { text: '品牌展示 Brand', link: '/packages/brand' },
      { text: '组合式函数 Hooks', link: '/packages/hooks' },
      { text: '图标 Icons', link: '/packages/icons' },
      { text: '国际化适配 I18n', link: '/packages/i18n' },
      { text: '主题 Themes', link: '/packages/themes' },
      { text: '自动导入 Resolver', link: '/packages/resolver' }
    ]
  }
]

export const resourceSidebar = [
  {
    text: '资源',
    collapsed: false,
    items: [
      { text: '资源总览', link: '/resources/' },
      { text: 'API 参考', link: '/resources/api-reference' },
      { text: '设计系统', link: '/resources/design-system' },
      { text: '主题工作台', link: '/resources/theme-lab' },
      { text: '成熟度', link: '/resources/maturity' },
      { text: '支持矩阵', link: '/resources/support' },
      { text: '在线示例', link: '/resources/live-examples' },
      { text: '发布中心', link: '/resources/release' },
      { text: '更新日志', link: '/resources/changelog' },
      { text: '设计令牌 Token', link: '/guide/token-reference' },
      { text: '色彩对比度', link: '/guide/color-contrast' },
      { text: '无障碍访问', link: '/guide/accessibility' },
      { text: '路线图', link: '/guide/roadmap' }
    ]
  },
  ...packageSidebar
]

export const componentSidebar = [
  {
    text: '组件总览',
    link: '/components/'
  },
  ...componentSidebarGroups
]

export const blockSidebar = [
  {
    text: '场景区块',
    collapsed: false,
    items: [
      { text: '区块总览', link: '/blocks/' },
      { text: '基础组件皮肤', link: '/blocks/foundation-skins' },
      { text: '资料校验', link: '/blocks/data-validation' },
      { text: '帮助中心', link: '/blocks/help-center' },
      { text: '发布设置', link: '/blocks/publish-settings' },
      { text: '资料库', link: '/blocks/data-feedback' },
      { text: '通知偏好', link: '/blocks/selection-overlays' },
      { text: '资源列表与编辑', link: '/blocks/resource-editor' },
      { text: '命令中心', link: '/blocks/command-center' },
      { text: '产品设置', link: '/blocks/product-settings' }
    ]
  }
]

export const sectionSidebars = {
  '/guide/': guideSidebar,
  '/components/': componentSidebar,
  '/packages/': packageSidebar,
  '/resources/': resourceSidebar,
  '/blocks/': blockSidebar
}

export const topNavItems = [
  { text: '指南', link: '/guide/' },
  { text: '组件', link: '/components/' },
  { text: '资源', link: '/resources/' }
]

export function docsManualChunks(id: string) {
  const moduleId = id.replace(/\\/g, '/')

  if (moduleId.includes('/docs/.vitepress/components/') && moduleId.includes('?raw')) {
    return 'docs-source-contracts'
  }

  if (moduleId.includes('/docs/.vitepress/data/liveExamples.ts')) {
    return 'docs-live-data'
  }

  if (moduleId.includes('/docs/.vitepress/theme-studio/previewRegistry')
    || moduleId.includes('/docs/.vitepress/components/theme-studio/previews/')) return

  if (moduleId.includes('/docs/.vitepress/theme-studio/')
    || moduleId.includes('/docs/.vitepress/components/theme-studio/')
    || moduleId.includes('/node_modules/zod/')
    || /\/@vueuse\+(?:core|shared)@14\./.test(moduleId)) {
    return 'docs-theme-studio'
  }

  if (moduleId.includes('/docs/.vitepress/components/VerificationDashboard.vue')) {
    return 'docs-verification'
  }

  if (moduleId.includes('/docs/.vitepress/components/SourceFileReference.vue')) {
    return 'docs-source'
  }

  if (moduleId.includes('/docs/.vitepress/components/ReleaseVerification.vue')) {
    return 'docs-release-verification'
  }

  if (moduleId.includes('/docs/.vitepress/components/LiveExampleMatrix.vue')) {
    return 'docs-live-example-matrix'
  }

  if (moduleId.includes('/docs/.vitepress/components/VersionHistory.vue')) {
    return 'docs-version-history'
  }

  if (moduleId.includes('/docs/.vitepress/components/ApiReferenceExplorer.vue')) {
    return 'docs-api-reference'
  }

  if (moduleId.includes('/docs/.vitepress/components/ComponentCatalog.vue')) {
    return 'docs-catalog'
  }

  if (moduleId.includes('/docs/.vitepress/components/IconGallery.vue')) {
    return 'docs-icons'
  }

  if (moduleId.includes('/docs/.vitepress/components/PackageComponents.vue')) {
    return 'docs-packages'
  }

  if (moduleId.includes('/docs/.vitepress/components/ThemeLab.vue')) {
    return 'docs-theme-lab'
  }
}

export default defineConfig({
  title: 'Yok UI',
  head: [['script', { id: 'yok-docs-palette' }, createDocsFirstPaintScript()]],
  transformHead({ head }) {
    // Yok UI 的偏好还包括家族和高对比；第二套首屏脚本会覆盖其配色判断。
    const oldMode = head.findIndex(([tag, attrs]) => tag === 'script' && attrs.id === 'check-dark-mode')
    if (oldMode >= 0) head.splice(oldMode, 1)
  },
  description: '清爽可爱的 Vue 3 组件系统',
  lang: 'zh-CN',
  cleanUrls: true,
  lastUpdated: true,
  vite: {
    // 交互示例中的真实控件沿用组件库样式，避免 Markdown 表格的边框、间距和斑马纹覆盖。
    css: { postcss: { plugins: [postcssIsolateStyles({ includeFiles: [/vp-doc\.css$/] })] } },
    resolve: {
      alias: [
        {
          find: '@yok-ui/themes/yok-light.css',
          replacement: new URL('../../packages/themes/src/themes/yok-light.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-clean.css',
          replacement: new URL('../../packages/themes/src/themes/yok-clean.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-candy.css',
          replacement: new URL('../../packages/themes/src/themes/yok-candy.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-mint.css',
          replacement: new URL('../../packages/themes/src/themes/yok-mint.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-ocean.css',
          replacement: new URL('../../packages/themes/src/themes/yok-ocean.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-sakura.css',
          replacement: new URL('../../packages/themes/src/themes/yok-sakura.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-lavender.css',
          replacement: new URL('../../packages/themes/src/themes/yok-lavender.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-sunrise.css',
          replacement: new URL('../../packages/themes/src/themes/yok-sunrise.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-forest.css',
          replacement: new URL('../../packages/themes/src/themes/yok-forest.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-ink.css',
          replacement: new URL('../../packages/themes/src/themes/yok-ink.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-peach.css',
          replacement: new URL('../../packages/themes/src/themes/yok-peach.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/yok-slate.css',
          replacement: new URL('../../packages/themes/src/themes/yok-slate.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes/all.css',
          replacement: new URL('../../packages/themes/src/themes/all.css', import.meta.url).pathname
        },
        {
          find: '@yok-ui/themes',
          replacement: new URL('../../packages/themes/src', import.meta.url).pathname
        },
        {
          find: '@yok-ui/core',
          replacement: new URL('../../packages/core/src', import.meta.url).pathname
        },
        {
          find: '@yok-ui/product',
          replacement: new URL('../../packages/product/src', import.meta.url).pathname
        },
        {
          find: '@yok-ui/hooks',
          replacement: new URL('../../packages/hooks/src', import.meta.url).pathname
        },
        {
          find: '@yok-ui/icons',
          replacement: new URL('../../packages/icons/src', import.meta.url).pathname
        },
        {
          find: '@yok-ui/i18n',
          replacement: new URL('../../packages/i18n/src', import.meta.url).pathname
        },
        {
          find: '@yok-ui/admin',
          replacement: new URL('../../packages/admin/src', import.meta.url).pathname
        },
        {
          find: '@yok-ui/brand',
          replacement: new URL('../../packages/brand/src', import.meta.url).pathname
        }
      ]
    },
    build: {
      // VitePress checks both client and SSR chunks. Keep the docs budget explicit
      // while heavy interactive widgets stay in named async chunks.
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          // 共享的 Vue 和 Yok UI 模块应独立分块，否则首页会反向加载整个工作台。
          onlyExplicitManualChunks: true,
          manualChunks: docsManualChunks
        }
      }
    }
  },
  themeConfig: {
    logo: {
      light: '/logo.svg',
      dark: '/logo.svg'
    },
    nav: topNavItems,
    sidebar: sectionSidebars,
    socialLinks: [{ icon: 'github', link: 'https://github.com/' }],
    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索文档',
            buttonAriaLabel: '搜索文档'
          },
          modal: {
            displayDetails: '显示详情',
            resetButtonTitle: '清除搜索条件',
            backButtonTitle: '关闭搜索',
            noResultsText: '没有找到相关结果',
            footer: {
              selectText: '选择',
              selectKeyAriaLabel: '回车键',
              navigateText: '切换',
              navigateUpKeyAriaLabel: '向上键',
              navigateDownKeyAriaLabel: '向下键',
              closeText: '关闭',
              closeKeyAriaLabel: 'Esc 键'
            }
          }
        }
      }
    },
    // Yok UI renders its own Element Plus style component TOC through the theme
    // aside slot, so the built-in VitePress "On this page" outline is disabled
    // to avoid duplicate right-side navigation.
    outline: false,
    lastUpdated: {
      text: '最后更新于'
    },
    docFooter: {
      prev: '上一页',
      next: '下一页'
    },
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色主题',
    darkModeSwitchTitle: '切换到深色主题',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '返回顶部',
    langMenuLabel: '切换语言',
    skipToContentLabel: '跳转到正文',
    footer: {
      message: '清爽、可爱、面向生产环境的 Vue 3 组件系统。',
      copyright: 'Yok UI 组件库'
    }
  }
})
