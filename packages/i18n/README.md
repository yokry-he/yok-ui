# @yok-ui/i18n

`@yok-ui/i18n` 用于把 Vue I18n 的当前语言同步给 Yok UI。它是可选适配包，`@yok-ui/core` 不会强制依赖 Vue I18n。

## 安装

```bash
pnpm add @yok-ui/core @yok-ui/i18n vue-i18n
```

## 1. 在应用入口安装 Vue I18n

```ts
// main.ts
import { createApp } from 'vue'
import { createI18n } from 'vue-i18n'
import App from './App.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'zh-CN',
  fallbackLocale: 'zh-CN',
  messages: {
    'zh-CN': {},
    'en-US': {},
    'ja-JP': {}
  }
})

createApp(App).use(i18n).mount('#app')
```

## 2. 同步给 Yok UI

```vue
<script setup lang="ts">
import { YConfigProvider } from '@yok-ui/core'
import { useYokVueI18n } from '@yok-ui/i18n'

const yokLocale = useYokVueI18n()
</script>

<template>
  <YConfigProvider :locale="yokLocale">
    <RouterView />
  </YConfigProvider>
</template>
```

`useYokVueI18n()` 必须在已经通过 `app.use(i18n)` 安装 Vue I18n 的组件 `setup()` 中调用。只需要中文且没有业务国际化需求时，不必安装本包，Yok UI 默认使用简体中文。

## 与全局偏好运行时协作

`createYokPreferences()` 负责持久化用户选择，Vue I18n 负责业务文案，当前偏好实例的 `locale` 可以直接作为桥接来源：

```ts
import { createYokPreferences } from '@yok-ui/core'
import { createYokVueI18nLocale } from '@yok-ui/i18n'

const preferences = createYokPreferences()
const yokLocale = createYokVueI18nLocale(preferences.locale)
```

业务应用如果同时允许 Vue I18n 主动切换语言，应在 watcher 中先比较新旧值，再同步到另一侧，避免相同语言反复写入。

## 覆盖组件文案

```ts
const yokLocale = useYokVueI18n({
  messages: {
    'zh-CN': {
      'common.confirm': '立即确认'
    }
  }
})
```

覆盖只影响当前 Provider，不会修改 Yok UI 的内置语言包。
