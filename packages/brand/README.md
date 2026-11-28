# @yok-ui/brand

Yok UI 的品牌、作品集与产品展示组件包。

## 安装

```bash
pnpm add @yok-ui/brand @yok-ui/core @yok-ui/themes
```

## 完整引入

```ts
import { createApp } from 'vue'
import YokCore from '@yok-ui/core'
import YokBrand from '@yok-ui/brand'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/style.css'
import '@yok-ui/brand/style.css'
import App from './App.vue'

createApp(App).use(YokCore).use(YokBrand).mount('#app')
```

## 按需引入

```ts
import { YBrandHero } from '@yok-ui/brand/brand-hero'
import { YFeatureGrid } from '@yok-ui/brand/feature-grid'
import '@yok-ui/themes/yok-light.css'
import '@yok-ui/core/styles/base.css'
import '@yok-ui/core/button/style.css'
import '@yok-ui/core/tag/style.css'
import '@yok-ui/brand/brand-hero/style.css'
import '@yok-ui/brand/feature-grid/style.css'
```

Brand 组件延续 Yok UI 清爽友好的视觉基调，同时支持更有表现力的首屏、作品集和产品站组合。Resolver 会自动识别 BrandHero 对 Button 和 Tag 的样式依赖。
