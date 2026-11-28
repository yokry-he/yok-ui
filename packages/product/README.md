# @yok-ui/product

Yok UI 的效率与开发体验组件包，提供命令面板、代码展示、复制操作和主题切换能力。

## 安装

```bash
pnpm add @yok-ui/product @yok-ui/core @yok-ui/themes
```

## 完整引入

```ts
import { createApp } from 'vue'
import YokCore from '@yok-ui/core'
import YokProduct from '@yok-ui/product'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/style.css'
import '@yok-ui/product/style.css'
import App from './App.vue'

createApp(App).use(YokCore).use(YokProduct).mount('#app')
```

## 按需引入

```ts
import { YCommandPalette } from '@yok-ui/product/command-palette'
import { YCopyButton } from '@yok-ui/product/copy-button'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/styles/base.css'
import '@yok-ui/core/button/style.css'
import '@yok-ui/product/command-palette/style.css'
import '@yok-ui/product/copy-button/style.css'
```

Product 组件依赖 Core 的 Token 与基础交互样式。使用 Resolver 时，基础样式和 `YCopyButton` 所需的 Button 样式会自动补齐。
