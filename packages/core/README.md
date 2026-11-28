# @yok-ui/core

Yok UI 的 Vue 3 核心组件包，提供清爽、友好并适合生产环境的基础组件、全局配置和交互基础设施。

## 安装

```bash
pnpm add @yok-ui/core @yok-ui/themes
```

## 完整引入

```ts
import { createApp } from 'vue'
import YokCore from '@yok-ui/core'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/style.css'
import App from './App.vue'

createApp(App).use(YokCore, {
  locale: 'zh-CN',
  size: 'md',
  density: 'comfortable',
  button: {
    autoInsertSpace: true
  }
}).mount('#app')
```

应用级配置会被所有后代组件继承。当某个页面或子树需要独立的语言、文字方向、主题、字体、层级基线、Token 或组件默认值时，可以使用 `YConfigProvider` 局部覆盖。

## 全局外观偏好

`createYokPreferences` 负责管理语言、主题模式、具体主题和字体偏好，并可持久化到 `localStorage`。它不会创建模块级单例，因此 SSR、多应用实例和测试环境可以分别创建自己的状态。

命名渐变主题使用同一个偏好实例管理。调用 `saveGradient({ name, seed, style, mode })` 收藏配方，`selectGradient(name)` 应用到全局。`updateGradient(originalName, recipe)` 可以原位更新或重命名，`deleteGradient(name)` 删除配方。传入可选参数，例如 `saveGradient(recipe, true)` 或 `updateGradient(originalName, recipe, true)`，可以在一次持久化写入中保存并应用配方。三个写入方法成功返回 `undefined`，失败返回可展示的中文提示。编辑当前配方时，名称、家族与配色一起更新；删除当前配方时保留其内置家族和明暗模式。


```ts
import { createApp } from 'vue'
import YokCore, { createYokPreferences } from '@yok-ui/core'
import '@yok-ui/themes/all.css'
import '@yok-ui/core/style.css'
import App from './App.vue'

const app = createApp(App)
const preferences = createYokPreferences({
  storageKey: 'my-app:preferences:v1'
})

app.use(YokCore)
app.use(preferences)
app.mount('#app')
```

在应用根组件中，将偏好状态传给 `YConfigProvider`：

```vue
<script setup lang="ts">
import { YConfigProvider, useYokPreferences } from '@yok-ui/core'

const preferences = useYokPreferences()
</script>

<template>
  <YConfigProvider v-bind="preferences.providerProps.value">
    <RouterView />
  </YConfigProvider>
</template>
```

常用操作：

```ts
preferences.setColorMode('system')
preferences.setTheme('yok-mint')
preferences.setLocale('zh-CN')
preferences.setFont('rounded')
preferences.reset()
```

`colorMode` 支持 `light`、`dark` 和 `system`。深色模式会使用 `yok-ink`；系统模式会监听 `prefers-color-scheme`。运行时还会同步根节点的 `lang`、`dir`、`data-yok-theme`、`data-yok-color-mode` 与字体 CSS 变量。

> SSR 注意：服务端渲染时不会访问 `window` 或 `localStorage`。请在客户端挂载后启动偏好同步，或通过 `storage: false` 禁用持久化并自行注入存储适配器。

## 按需引入

需要最稳定的组件级裁剪时，推荐同时使用 JavaScript 和 CSS 组件子路径；主题和基础样式在应用入口各导入一次即可。

```ts
import { YButton, YButtonGroup } from '@yok-ui/core/button'
import { YInput } from '@yok-ui/core/input'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/styles/base.css'
import '@yok-ui/core/button/style.css'
import '@yok-ui/core/input/style.css'
```

`@yok-ui/core/style.css` 仍是受支持的完整样式入口。使用 `@yok-ui/resolver` 时不需要手写组件 CSS，Resolver 会默认生成这些按需样式导入。

包根入口仍可用于一次导入多个组件：

```vue
<script setup lang="ts">
import {
  YButton,
  YCheckTag,
  YConfigProvider,
  YDateTimePicker,
  YInput,
  YInputOtp,
  YInputTag,
  YTimeSelect
} from '@yok-ui/core'
import type { YokThemeTokens } from '@yok-ui/themes'

const yokCustomTheme = {
  color: {
    primary: '#147a65',
    primarySoft: '#e8fbf5',
    accentPink: '#ff8fb3',
    accentBlue: '#7cc7ff',
    accentYellow: '#ffd76d',
    surface: '#fffdfa',
    surfaceMuted: '#f6f8f7',
    text: '#25302d',
    textMuted: '#68736f',
    border: '#dfe8e4',
    danger: '#b83a48',
    warning: '#956600',
    success: '#167a59'
  },
  radius: {
    xs: '6px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '22px'
  },
  space: {
    1: '4px',
    2: '8px',
    3: '12px',
    4: '16px',
    5: '20px',
    6: '24px'
  },
  shadow: {
    soft: '0 8px 24px rgba(37, 48, 45, 0.08)',
    pop: '0 14px 40px rgba(37, 48, 45, 0.12)'
  },
  motion: {
    fast: '120ms ease',
    normal: '180ms ease'
  },
  zIndex: {
    tooltip: '900',
    floating: '1000',
    drawer: '1900',
    modal: '2000',
    toast: '3000'
  }
} satisfies YokThemeTokens
</script>

<template>
  <YConfigProvider locale="zh-CN" theme="yok-light" font="system" :tokens="yokCustomTheme">
    <YInput label="项目名称" />
    <YDateTimePicker label="发布时间" model-value="2026-07-04 20:30" />
    <YTimeSelect label="开始时间" model-value="09:00" start="08:30" end="18:30" step="00:15" />
    <YInputOtp label="验证码" :length="6" />
    <YInputTag label="标签" placeholder="按 Enter 添加" />
    <YCheckTag checked tone="success">核心包</YCheckTag>
    <YButton variant="primary">创建</YButton>
  </YConfigProvider>
</template>
```

`YThemeProvider` 仍作为兼容入口保留，用于已有的仅主题配置场景。只需要基础焦点环和共享工具样式时，可单独引入 `@yok-ui/core/styles/base.css`，无需加载全部组件样式。

## 交互基础设施

对于浮层定位、焦点约束等高风险交互，Yok UI 优先使用成熟基础库，并通过内部适配层保持公共 API 稳定。

| 能力 | 基础库 | 使用组件 |
| --- | --- | --- |
| 浮层定位与碰撞处理 | `@floating-ui/vue` | Tooltip、Popover、Dropdown、Select、Cascader、TreeSelect、DatePicker、TimePicker |
| 模态焦点管理 | `focus-trap` | Modal、Drawer、MessageBox、Tour |
| 全局层级顺序 | `useLayerStack` | 浮层、遮罩层与消息反馈组件 |
| 点击外部关闭 | `useDismissableLayer` | 点击触发的非模态浮层 |

内部 composable 统一处理自动更新、边界碰撞、焦点恢复和关闭逻辑，业务组件无需依赖第三方库的内部 DOM 结构。

## 主题作用域

在 `YConfigProvider` 上设置 `themeFamily` 和 `themeMode`。子级可单独覆盖模式、密度、字体、动效和令牌。浮层默认跟随最近作用域。全局选项、旧存储迁移和完整用法见 [V2 迁移指南](../../docs/guide/theme-migration-v2.md)。
