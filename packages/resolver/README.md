# @yok-ui/resolver

Yok UI Vue 3 组件包的自动导入解析器，适配 `unplugin-vue-components`。

## 安装

```bash
pnpm add -D unplugin-vue-components @yok-ui/resolver
```

## Vite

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

Resolver 会将 `YButton`、`YDataTable`、`YBrandHero` 等组件解析到对应的组件子路径，例如 `@yok-ui/core/button`。默认附带组件级 CSS，并自动补齐 Core 基础样式及组合组件依赖；例如 DataTable 会同时带上 Table 和 Pagination 样式。

## 配置项

```ts
YokUiResolver({
  importStyle: true,
  packages: ['@yok-ui/core', '@yok-ui/admin'],
  exclude: ['YButton']
})
```

- `importStyle`：默认按组件加载 CSS；设为 `'package'` 可继续使用包级 `style.css`，设为 `false` 时完全关闭自动样式。
- `packages`：限制允许自动导入的 Yok UI 包。
- `exclude`：排除指定组件名，交给手写导入或其他 resolver 处理。
