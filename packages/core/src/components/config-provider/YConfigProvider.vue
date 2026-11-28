<script setup lang="ts">
import { computed, inject, provide, ref } from 'vue'
import {
  createYokLayerStackManager,
  yokLayerStackInjectionKey
} from '../../composables/useLayerStack'
import { yokTeleportTargetInjectionKey } from '../../composables/useTeleportTarget'
import {
  createYokConfigContext,
  resolveYokScopeStyle,
  yokConfigInjectionKey,
  type YokConfigProviderProps
} from './context'

defineOptions({
  name: 'YConfigProvider'
})

const props = defineProps<YokConfigProviderProps>()
const parentConfig = inject(yokConfigInjectionKey, undefined)
const config = createYokConfigContext(props, parentConfig)
const parentLayerStack = inject(yokLayerStackInjectionKey, null)
const layerStack = parentLayerStack ?? createYokLayerStackManager()
const teleportTarget = ref<HTMLElement | null>(null)

const providerStyle = computed(() => resolveYokScopeStyle(config))

provide(yokConfigInjectionKey, config)
provide(yokLayerStackInjectionKey, layerStack)
provide(yokTeleportTargetInjectionKey, teleportTarget)
</script>

<template>
  <div
    class="yok-config-provider"
    :data-yok-size="config.size.value"
    :data-yok-namespace="config.namespace.value"
    :data-yok-theme="config.theme.value"
    :data-yok-theme-family="config.themeFamily.value"
    :data-yok-theme-mode="config.themeMode.value"
    :data-yok-density="config.themeV2Active.value ? config.themeDensity.value : config.density.value"
    :data-yok-font="config.font.value"
    :data-yok-motion="config.themeMotion.value"
    :data-yok-z-index="config.zIndex.value"
    :lang="config.locale.value"
    :dir="config.direction.value"
    :style="providerStyle"
  >
    <div ref="teleportTarget" class="yok-config-provider__portal" data-yok-portal />
    <slot />
  </div>
</template>

<style scoped>
.yok-config-provider {
  min-width: 0;
  background: var(--yok-color-surface);
  color: var(--yok-color-text);
  font-family: var(--yok-font-family);
}

.yok-config-provider[data-yok-theme-mode] {
  color-scheme: light;
}

.yok-config-provider[data-yok-theme-mode="dark"] {
  color-scheme: dark;
}

.yok-config-provider__portal {
  display: contents;
}
</style>
