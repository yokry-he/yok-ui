# 安装 Yok UI 0.2.0

在 Vue 3.5 项目中安装核心组件和主题样式。npm 上的 9 个 `@yok-ui/*` 包均已发布为 `0.2.0`。

```bash
npm install @yok-ui/core@0.2.0 @yok-ui/themes@0.2.0
# 使用 pnpm
pnpm add @yok-ui/core@0.2.0 @yok-ui/themes@0.2.0
```

从 0.1.0 升级时，请同步更新项目已直接依赖的 Yok UI 包，尤其是核心包与主题包。完成下方「全量注册」后，可在 App.vue 中放入 `<YButton>保存</YButton>` 验证组件与样式。

需要跟随 Vue I18n 切换组件语言时，另行安装适配包：

```bash
npm install @yok-ui/i18n@0.2.0 vue-i18n@^11
```

## 兼容性 Compatibility

Yok UI 面向 Vue 3.5.x 或更高的 3.x 版本 和现代浏览器。浏览器基线为 Chrome 85+、Edge 85+、Firefox 79+、Safari 14.1+，不支持 IE。完整运行时、SSR、构建工具、CSS 变量和自动导入边界见 [Support Matrix](/resources/support)。

## 包预设 Package presets

```bash
# personal product
pnpm add @yok-ui/core@0.2.0 @yok-ui/product@0.2.0 @yok-ui/themes@0.2.0

# admin console
pnpm add @yok-ui/core@0.2.0 @yok-ui/admin@0.2.0 @yok-ui/themes@0.2.0

# brand website
pnpm add @yok-ui/core@0.2.0 @yok-ui/brand@0.2.0 @yok-ui/themes@0.2.0

# full system
pnpm add @yok-ui/core@0.2.0 @yok-ui/product@0.2.0 @yok-ui/admin@0.2.0 @yok-ui/brand@0.2.0 @yok-ui/themes@0.2.0
```

## 样式 Styles

```ts
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/themes/yok-clean.css'
import '@yok-ui/themes/yok-candy.css'
import '@yok-ui/core/style.css'
import '@yok-ui/product/style.css'
import '@yok-ui/admin/style.css'
import '@yok-ui/brand/style.css'
```

主题包只提供 Token CSS。四个组件包都保留 `style.css` 全量入口：适合完整注册、原型和不敏感于体积的应用。正式产品也可以改用组件级样式入口，例如 `@yok-ui/core/button/style.css`，只让实际使用的组件样式进入构建图。

## 完整导入 Full import

适合原型、文档站、内部后台和希望快速启动的项目。

```ts
import { createApp } from 'vue'
import YokCore from '@yok-ui/core'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/style.css'
import App from './App.vue'

createApp(App).use(YokCore).mount('#app')
```

## 包插件 Package plugins

按业务场景组合分包时，先安装 Core，再安装场景包。Product、Admin 和 Brand 包不会替你重复注册 Core 组件，这样可以保持包边界清晰，也方便未来做按包裁剪。

```ts
import { createApp } from 'vue'
import YokCore from '@yok-ui/core'
import YokProduct from '@yok-ui/product'
import YokAdmin from '@yok-ui/admin'
import YokBrand from '@yok-ui/brand'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/style.css'
import '@yok-ui/product/style.css'
import '@yok-ui/admin/style.css'
import '@yok-ui/brand/style.css'
import App from './App.vue'

createApp(App)
  .use(YokCore)
  .use(YokProduct)
  .use(YokAdmin)
  .use(YokBrand)
  .mount('#app')
```

每个包也提供命名插件导出，适合需要更明确命名的应用入口：

```ts
import { YokCore } from '@yok-ui/core'
import { YokAdmin } from '@yok-ui/admin'
```

## 按需导入 On-demand import

适合正式产品页面和组件级示例。Yok UI 提供稳定的 JavaScript、类型和 CSS 组件子路径；推荐配合 Resolver 自动处理组件及其跨包样式依赖。

### 组件子路径（推荐）

组件子路径让构建工具直接定位到单个组件入口，构建结果更可预测，也适合对首屏体积有明确要求的项目。

```vue
<script setup lang="ts">
import { YButton } from '@yok-ui/core/button'
import { YInput } from '@yok-ui/core/input'
import { YDataTable } from '@yok-ui/admin/data-table'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/styles/base.css'
import '@yok-ui/core/button/style.css'
import '@yok-ui/core/input/style.css'
import '@yok-ui/core/table/style.css'
import '@yok-ui/core/pagination/style.css'
import '@yok-ui/admin/data-table/style.css'
</script>
```

子路径使用组件目录的短横线命名，例如 `button`、`date-picker`、`command-palette`。同一目录中的关联组件共用一个入口：`YButton`、`YButtonGroup` 和 `YIconButton` 都从 `@yok-ui/core/button` 导入。

每个目录都提供同名样式子路径：`@yok-ui/core/button` 对应 `@yok-ui/core/button/style.css`。Core 组件还需要在应用入口引入一次 `@yok-ui/core/styles/base.css`，它包含焦点环、屏幕阅读器工具类和共享交互动效。

组合组件可能依赖其他组件样式。例如 `YDataTable` 内部使用 `YTable` 和 `YPagination`，手动按需引入时必须同时导入这两个 Core 样式。建议中大型项目使用下方 Resolver，它会按正确顺序加入基础样式、依赖组件样式和当前组件样式，并自动去重。

### 包根入口

包根入口保留完整兼容性，适合一次使用多个同包组件的页面；现代构建工具会继续执行 Tree Shaking。

```vue
<script setup lang="ts">
import { YButton, YInput, YThemeProvider } from '@yok-ui/core'
</script>

<template>
  <YThemeProvider theme="yok-candy">
    <YInput label="Project name" />
    <YButton variant="primary">Create</YButton>
  </YThemeProvider>
</template>
```

## 自动导入 Auto import

适合中大型项目。Yok UI 提供 `@yok-ui/resolver`，可以接入 `unplugin-vue-components`，让模板中的 `YButton`、`YDataTable`、`YBrandHero` 自动解析到正确分包。默认采用组件级样式：只加载当前组件、Core 基础样式和必要的组合依赖。

```bash
pnpm add -D unplugin-vue-components @yok-ui/resolver@0.2.0
```

```ts
import Components from 'unplugin-vue-components/vite'
import { YokUiResolver } from '@yok-ui/resolver'

export default {
  plugins: [
    Components({
      resolvers: [YokUiResolver()]
    })
  ]
}
```

如果你的应用入口已经手动导入了所有 Yok UI 样式，可以关闭 resolver 的样式 side effect：

```ts
YokUiResolver({ importStyle: false })
```

迁移中的旧项目可以继续使用包级样式，不改变原有 CSS 加载边界：

```ts
YokUiResolver({ importStyle: 'package' })
```

`importStyle: true`、`'css'` 或 `'component'` 都表示组件级样式模式，也是默认行为。

## 场景包 Scene packages

```vue
<script setup lang="ts">
import { YPageHeader, YMetricCard } from '@yok-ui/admin'
import { YBrandHero, YFeatureGrid } from '@yok-ui/brand'
</script>
```

## 导出约定 Export contract

Yok UI 的包入口经过测试约束：文档 registry 登记的组件必须能从对应包根入口导入，每个 `src/components/*/index.ts` 也必须被包根入口导出。新增组件时如果忘记补 `src/index.ts`，`pnpm test` 会直接失败。

## 包选择 Package choices

| Need | Install |
| --- | --- |
| 基础按钮、表单、标签、主题 | `@yok-ui/core @yok-ui/themes` |
| 命令面板、复制按钮、代码展示 | `@yok-ui/product` |
| 后台管理组件 | `@yok-ui/admin` |
| 官网/作品集组件 | `@yok-ui/brand` |
