<script setup lang="ts">
import { computed } from 'vue'
import YInternalIcon from '../_internal/YInternalIcon.vue'
import { useYokConfig } from '../config-provider'

defineOptions({
  name: 'YNotification'
})

export type YNotificationTone = 'info' | 'success' | 'warning' | 'danger'
export type YNotificationRole = 'status' | 'alert'

interface Props {
  tone?: YNotificationTone
  title?: string
  closable?: boolean
  role?: YNotificationRole
  closeLabel?: string
}

const props = withDefaults(defineProps<Props>(), {
  tone: 'info',
  title: '',
  closable: true,
  role: 'status',
  closeLabel: ''
})

defineEmits<{
  close: []
}>()

const toneIcons = { info: 'info', success: 'check', warning: 'warning', danger: 'error' } as const
const yokConfig = useYokConfig()
const resolvedCloseLabel = computed(() => props.closeLabel || yokConfig.t('notification.close'))
</script>

<template>
  <article
    class="yok-notification"
    :class="`yok-notification--${tone}`"
    :role="role"
    aria-atomic="true"
  >
    <span class="yok-notification__mark" aria-hidden="true"><YInternalIcon :name="toneIcons[tone]" /></span>
    <div class="yok-notification__content">
      <h3 v-if="title" class="yok-notification__title">{{ title }}</h3>
      <div class="yok-notification__body">
        <slot />
      </div>
    </div>
    <button
      v-if="closable"
      class="yok-notification__close yok-focus-ring"
      type="button"
      :aria-label="resolvedCloseLabel"
      @click.stop="$emit('close')"
    >
      <YInternalIcon name="close" />
    </button>
  </article>
</template>

<style scoped>
.yok-notification {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--yok-space-3);
  width: 100%;
  max-width: 380px;
  box-sizing: border-box;
  overflow-wrap: anywhere;
  border: 1px solid var(--yok-color-border);
  border-radius: var(--yok-radius-lg);
  background: var(--yok-color-surface);
  box-shadow: var(--yok-shadow-pop);
  color: var(--yok-color-text);
  padding: var(--yok-space-4);
}

.yok-notification__mark {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 12%, var(--yok-color-surface));
}

.yok-notification__content {
  min-width: 0;
}

.yok-notification__title {
  margin: 0;
  color: var(--yok-color-text);
  font-size: 15px;
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: 0;
}

.yok-notification__body {
  margin-top: var(--yok-space-1);
  color: var(--yok-color-textMuted);
  font-size: 14px;
  line-height: 1.6;
}

.yok-notification__close {
  align-self: start;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--yok-radius-sm);
  background: transparent;
  color: var(--yok-color-textMuted);
  cursor: pointer;
  flex: 0 0 28px;
  font-size: 20px;
  line-height: 1;
}

.yok-notification__close:hover {
  color: var(--yok-color-text);
}

.yok-notification--info {
  color: var(--yok-color-primary);
}

.yok-notification--success {
  color: var(--yok-color-success);
}

.yok-notification--warning {
  color: var(--yok-color-warning);
}

.yok-notification--danger {
  color: var(--yok-color-danger);
}
@media (pointer: coarse) {
  .yok-notification__close { width: 44px; height: 44px; }
}
</style>
