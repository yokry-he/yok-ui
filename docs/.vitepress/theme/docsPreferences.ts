import { watch, type Ref } from 'vue'
import {
  createYokPreferences,
  type YokPreferences,
  type YokPreferencesOptions
} from '@yok-ui/core'

export const DOCS_PREFERENCES_STORAGE_KEY = 'yok-ui:docs-preferences:v2'

export function createDocsPreferences(options: YokPreferencesOptions = {}) {
  return createYokPreferences({
    defaultLocale: 'zh-CN',
    defaultFamily: 'verdant',
    defaultMode: 'system',
    deferStorage: true,
    legacyStorageKey: 'yok-ui:docs-preferences:v1',
    storageKey: DOCS_PREFERENCES_STORAGE_KEY,
    ...options
  })
}

export function syncDocsDarkMode(preferences: YokPreferences, isDark: Ref<boolean>) {
  const stopPreferences = watch(
    preferences.resolvedColorMode,
    (mode) => {
      const nextDark = mode === 'dark'
      if (isDark.value !== nextDark) {
        isDark.value = nextDark
      }
    },
    { immediate: true, flush: 'sync' }
  )
  const stopVitePress = watch(
    isDark,
    (nextDark) => {
      if (nextDark !== (preferences.resolvedColorMode.value === 'dark')) {
        preferences.setColorMode(nextDark ? 'dark' : 'light')
      }
    },
    { flush: 'sync' }
  )

  return () => {
    stopPreferences()
    stopVitePress()
  }
}
