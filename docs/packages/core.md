<script setup lang="ts">
const corePreviewSetup = [
  "import { YButton, YDescriptions, YStatistic, YTag } from '@yok-ui/core'",
  '',
  'const coverageItems = [',
  "  { key: 'button', label: 'Actions', value: 'YButton, YIconButton' },",
  "  { key: 'form', label: 'Forms', value: 'Input, Select, VirtualizedSelect, DatePickerPanel, CascaderPanel, Form' },",
  "  { key: 'data', label: 'Data', value: 'Table, Virtual Table, Virtual Tree, List, Descriptions, Statistic, Timeline, Tree' },",
  "  { key: 'feedback', label: 'Feedback', value: 'Alert, Message, Result, Empty' }",
  ']'
].join('\n')

const corePreviewCode = [
  '<div class="core-preview-metrics">',
  '  <YStatistic title="Core components" :value="55" suffix="ready" tone="success" />',
  '  <YStatistic title="Data display" :value="8" suffix="patterns" tone="info" />',
  '</div>',
  '<YDescriptions',
  '  bordered',
  '  title="Core coverage"',
  '  description="Shared primitives for product, admin and brand packages."',
  '  :column="2"',
  '  :items="coverageItems"',
  '>',
  '  <template #extra>',
  '    <YButton size="sm" variant="primary">Create</YButton>',
  '  </template>',
  '  <template #item-data>',
  '    <YTag tone="success">Table, Virtual Table, Virtual Tree, List, Descriptions, Statistic, Timeline, Tree</YTag>',
  '  </template>',
  '</YDescriptions>'
].join('\n')
</script>

# 核心组件包 @yok-ui/core

Core 包提供所有场景共享的组件和交互语言。

## 安装 Install

```bash
pnpm add @yok-ui/core @yok-ui/themes
```

## 导入 Import

完整引入：

```ts
import { createApp } from 'vue'
import YokCore from '@yok-ui/core'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/style.css'
import App from './App.vue'

createApp(App).use(YokCore).mount('#app')
```

按需导入：

```ts
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/style.css'
import { YButton, YCol, YDateTimePicker, YDescriptions, YFlex, YInput, YInputOtp, YInputTag, YList, YRow, YStatistic, YThemeProvider, YTimeSelect, YVirtualizedSelect } from '@yok-ui/core'
```

## 全局偏好设置

需要在整个应用中持久化主题、颜色模式、组件语言和字体时，可以安装全局偏好实例：

```ts
// main.ts
import { createApp } from 'vue'
import { createYokPreferences } from '@yok-ui/core'
import '@yok-ui/themes/all.css'
import '@yok-ui/core/style.css'
import App from './App.vue'

const preferences = createYokPreferences({
  defaultLocale: 'zh-CN',
  defaultTheme: 'yok-light',
  defaultColorMode: 'system',
  defaultFont: 'system'
})

createApp(App).use(preferences).mount('#app')
```

在根组件中将响应式配置交给 `YConfigProvider`：

```vue
<script setup lang="ts">
import { useYokPreferences, YConfigProvider } from '@yok-ui/core'

const { providerProps } = useYokPreferences()
</script>

<template>
  <YConfigProvider v-bind="providerProps">
    <RouterView />
  </YConfigProvider>
</template>
```

运行时提供 `setTheme`、`setColorMode`、`setLocale`、`setFont` 和 `reset`。`system` 模式跟随 `prefers-color-scheme`，深色统一使用 `yok-ink`，恢复浅色时会保留此前选择的浅色主题。

### SSR 注意事项

- 必须为每个服务端请求单独调用 `createYokPreferences()`，不要把实例放在服务端模块级单例中。
- 服务端没有 `window`、`document` 或 `localStorage` 时不会产生副作用。
- 客户端执行 `app.use(preferences)` 后才会同步根节点属性和持久化状态。
- 默认存储键是 `yok-ui:preferences:v1`。修改键名相当于启用一套新的偏好数据，旧数据不会自动迁移。

## 组件清单 Components

<PackageComponents package-name="@yok-ui/core" />

## 预览 Preview

<DocDemo
  title="Core 包覆盖范围 Core package coverage"
  description="用统计、描述列表和操作按钮展示 Core 包在基础交互、表单、数据展示和反馈场景中的覆盖范围。"
  :code="corePreviewCode"
  :setup="corePreviewSetup"
  :usage="['package preview', 'descriptions', 'statistics']"
>
  <div class="core-preview-metrics">
    <YStatistic title="Core components" :value="55" suffix="ready" tone="success" />
    <YStatistic title="Data display" :value="8" suffix="patterns" tone="info" />
  </div>
  <YDescriptions
    bordered
    title="Core coverage"
    description="Shared primitives for product, admin and brand packages."
    :column="2"
    :items="[
      { key: 'button', label: 'Actions', value: 'YButton, YIconButton' },
      { key: 'form', label: 'Forms', value: 'Input, Select, VirtualizedSelect, CascaderPanel, TimeSelect, Form, Upload' },
      { key: 'data', label: 'Data', value: 'Table, Virtual Table, Virtual Tree, List, Descriptions, Statistic, Timeline, Tree' },
      { key: 'feedback', label: 'Feedback', value: 'Alert, Message, Result, Empty' }
    ]"
  >
    <template #extra>
      <YButton size="sm" variant="primary">Create</YButton>
    </template>
    <template #item-data>
      <YTag tone="success">Table, Virtual Table, Virtual Tree, List, Descriptions, Statistic, Timeline, Tree</YTag>
    </template>
  </YDescriptions>
</DocDemo>

<style scoped>
.core-preview-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

@media (max-width: 640px) {
  .core-preview-metrics {
    grid-template-columns: 1fr;
  }
}
</style>
