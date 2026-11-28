<script setup lang="ts">
import type {
  DeepPartial,
  YokThemeDefinition,
  YokThemeDensitySelection,
  YokThemeFamilyId,
  YokThemeFontSelection,
  YokThemeMode,
  YokThemeMotion,
  YokThemeName,
  YokThemeTokens
} from '@yok-ui/themes'
import {
  YConfigProvider,
  type YokConfigDensity,
  type YokFontInput
} from '../config-provider'

defineOptions({
  name: 'YThemeProvider'
})

interface Props {
  theme?: YokThemeName
  density?: YokConfigDensity
  font?: YokFontInput
  tokens?: YokThemeTokens
  themeFamily?: YokThemeFamilyId
  themeMode?: YokThemeMode
  themeDensity?: YokThemeDensitySelection
  themeFont?: YokThemeFontSelection
  themeMotion?: YokThemeMotion
  themeOverrides?: DeepPartial<YokThemeDefinition>
}

defineProps<Props>()
</script>

<template>
  <YConfigProvider
    class="yok-theme-provider"
    :theme="theme"
    :density="density"
    :font="font"
    :tokens="tokens"
    :theme-family="themeFamily"
    :theme-mode="themeMode"
    :theme-density="themeDensity"
    :theme-font="themeFont"
    :theme-motion="themeMotion"
    :theme-overrides="themeOverrides"
  >
    <slot />
  </YConfigProvider>
</template>
