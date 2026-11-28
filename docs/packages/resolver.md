# 自动导入解析器 @yok-ui/resolver

Resolver 包服务自动导入生态。它为 `unplugin-vue-components` 提供 Yok UI 组件解析能力，让业务项目可以在模板中直接使用组件，同时自动注入对应包的样式入口。

## 安装 Install

```bash
pnpm add -D unplugin-vue-components @yok-ui/resolver
```

## Vite 配置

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

## 结果 Result

```vue
<template>
  <YButton variant="primary">创建</YButton>
  <YDataTable :columns="columns" :data="rows" />
  <YBrandHero title="Yok UI" />
</template>
```

Resolver 会按组件生成稳定的子路径导入：`YButton` 对应 `@yok-ui/core/button`，`YDataTable` 对应 `@yok-ui/admin/data-table`，`YBrandHero` 对应 `@yok-ui/brand/brand-hero`。它默认返回组件级 CSS side effect，而不是整个包的样式。

组合组件的样式依赖也会一起解析。例如 `YDataTable` 会依次加载 Core 基础样式、Table、Pagination 和 DataTable 自身样式；`YBrandHero` 会加载 Button、Tag 和自身样式。依赖列表会去重，业务项目不需要了解组件内部组合关系。

同目录关联组件会自动复用正确入口，例如 `YButtonGroup` 和 `YIconButton` 都解析到 `@yok-ui/core/button`，不依赖容易出错的组件名猜测。

## 配置项 Options

```ts
YokUiResolver({
  importStyle: true,
  packages: ['@yok-ui/core', '@yok-ui/admin'],
  exclude: ['YButton']
})
```

<div class="docs-table-wrap">

| 配置项 | 说明 |
| --- | --- |
| `importStyle` | 默认为组件级样式。`true`、`'css'`、`'component'` 使用按需 CSS；`'package'` 使用原有包级 `style.css`；`false` 不返回样式 side effect。 |
| `packages` | 限制可解析的 Yok UI 包，适合只启用 Core 或 Admin 的项目。 |
| `exclude` | 指定不自动解析的组件名，交给项目手写 import 或自定义 resolver 处理。 |

</div>
