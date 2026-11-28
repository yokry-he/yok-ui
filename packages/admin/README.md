# @yok-ui/admin

Yok UI 的后台工作流与数据操作组件包，面向高频、信息密集的管理场景。

## 安装

```bash
pnpm add @yok-ui/admin @yok-ui/core @yok-ui/themes
```

## 完整引入

```ts
import { createApp } from 'vue'
import YokCore from '@yok-ui/core'
import YokAdmin from '@yok-ui/admin'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/style.css'
import '@yok-ui/admin/style.css'
import App from './App.vue'

createApp(App).use(YokCore).use(YokAdmin).mount('#app')
```

## 按需引入

```ts
import { YDataTable } from '@yok-ui/admin/data-table'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/styles/base.css'
import '@yok-ui/core/table/style.css'
import '@yok-ui/core/pagination/style.css'
import '@yok-ui/admin/data-table/style.css'
```

Admin 组件组合 Core 基础能力，用于数据页面、筛选、保存视图、审批意见、审核工作流和批量操作。组合依赖较多，正式项目优先使用 `@yok-ui/resolver`，它会自动补齐并去重 Core 组件样式。
