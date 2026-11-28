<script setup lang="ts">
import { ref, watch } from 'vue'
import { YDrawer, YIcon, YIconButton, YPopover } from '@yok-ui/core'
import { YPaletteIcon } from '@yok-ui/icons'
import AppearanceSettingsPanel from './AppearanceSettingsPanel.vue'

const desktopEditing = ref(false)
const popoverOpen = ref(false)
const drawerOpen = ref(false)
watch(popoverOpen, open => { if (!open) desktopEditing.value = false })
const drawerId = 'docs-appearance-settings-drawer'
</script>

<template>
  <div class="appearance-settings">
    <YPopover
      v-model:open="popoverOpen"
      class="appearance-settings__desktop"
      title="外观设置"
      trigger-label="打开外观设置"
      placement="bottom-end"
      :width="desktopEditing ? 860 : 440"
    >
      <template #trigger>
        <span class="appearance-settings__trigger-icon" aria-hidden="true">
          <YIcon size="18">
            <YPaletteIcon :size="18" />
          </YIcon>
        </span>
      </template>
      <AppearanceSettingsPanel @editing="desktopEditing = $event" />
    </YPopover>

    <YIconButton
      class="appearance-settings__mobile-trigger"
      label="打开外观设置"
      size="md"
      :aria-expanded="drawerOpen ? 'true' : 'false'"
      :aria-controls="drawerId"
      @click="drawerOpen = true"
    >
      <YIcon size="19">
        <YPaletteIcon :size="19" />
      </YIcon>
    </YIconButton>

    <YDrawer
      :id="drawerId"
      :open="drawerOpen"
      title="外观设置"
      description="调整 Yok UI 文档中的主题、组件语言与字体。"
      @close="drawerOpen = false"
    >
      <AppearanceSettingsPanel />
    </YDrawer>
  </div>
</template>

<style scoped>
.appearance-settings {
  display: inline-flex;
  align-items: center;
  margin-left: 8px;
}

.appearance-settings__desktop {
  display: inline-flex;
}

.appearance-settings__trigger-icon {
  display: inline-grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid var(--yok-color-border);
  border-radius: 8px;
  background: var(--yok-color-surface);
  color: var(--yok-color-text);
}

.appearance-settings__mobile-trigger {
  display: none;
}

@media (max-width: 767px) {
  .appearance-settings {
    margin-left: 4px;
  }

  .appearance-settings__desktop {
    display: none;
  }

  .appearance-settings__mobile-trigger {
    display: inline-grid;
  }
}
</style>
