<script setup lang="ts">
import { computed } from 'vue'
import YInternalIcon from '../_internal/YInternalIcon.vue'
import { useYokConfig } from '../config-provider'

defineOptions({
  name: 'YAlert'
})

export type YAlertTone = 'info' | 'success' | 'warning' | 'danger'
export type YAlertRole = 'status' | 'alert'
export type YAlertVariant = 'soft' | 'outline' | 'solid'
export type YAlertSize = 'sm' | 'md' | 'lg'

interface Props {
  tone?: YAlertTone
  title?: string
  closable?: boolean
  role?: YAlertRole
  closeLabel?: string
  closeText?: string
  icon?: string
  showIcon?: boolean
  variant?: YAlertVariant
  size?: YAlertSize
  banner?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  tone: 'info',
  title: '',
  closable: false,
  role: 'status',
  closeLabel: '',
  closeText: '',
  icon: '',
  showIcon: true,
  variant: 'soft',
  size: 'md',
  banner: false
})

defineEmits<{
  close: []
}>()

const yokConfig = useYokConfig()

const toneIconNames = {
  info: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'error'
} as const

const resolvedIconName = computed(() => toneIconNames[props.tone])
const resolvedCloseLabel = computed(() => props.closeLabel || yokConfig.t('alert.close'))
const liveMode = computed(() => props.role === 'alert' ? 'assertive' : 'polite')
const alertClasses = computed(() => [
  `yok-alert--${props.tone}`,
  `yok-alert--${props.variant}`,
  `yok-alert--${props.size}`,
  {
    'yok-alert--banner': props.banner
  }
])
</script>

<template>
  <div
    class="yok-alert"
    :class="alertClasses"
    :role="role"
    :aria-live="liveMode"
    aria-atomic="true"
  >
    <span v-if="showIcon" class="yok-alert__icon" aria-hidden="true">
      <slot name="icon">
        <template v-if="icon">{{ icon }}</template>
        <YInternalIcon v-else :name="resolvedIconName" />
      </slot>
    </span>
    <div class="yok-alert__body">
      <div class="yok-alert__content">
        <strong v-if="title" class="yok-alert__title">{{ title }}</strong>
        <div v-if="$slots.default" class="yok-alert__description"><slot /></div>
      </div>
      <div v-if="$slots.action" class="yok-alert__action"><slot name="action" /></div>
    </div>
    <button
      v-if="closable"
      class="yok-alert__close yok-focus-ring"
      type="button"
      :aria-label="resolvedCloseLabel"
      @click="$emit('close')"
    >
      <template v-if="closeText">{{ closeText }}</template>
      <YInternalIcon v-else name="close" />
    </button>
  </div>
</template>

<style scoped>
.yok-alert {
  display: flex;
  min-width: 0;
  gap: 8px;
  align-items: flex-start;
  border: 1px solid var(--yok-color-border);
  border-radius: var(--yok-radius-lg);
  background: var(--yok-color-surfaceMuted);
  color: var(--yok-color-text);
  padding: var(--yok-space-4);
}

.yok-alert__icon {
  display: inline-grid;
  width: 24px;
  height: 24px;
  flex: none;
  place-items: center;
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 12%, transparent);
  font-size: 13px;
  font-weight: 800;
  line-height: 1;
}

.yok-alert__body {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.yok-alert__content {
  flex: 1 1 12rem;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--yok-color-text);
}

.yok-alert__title,
.yok-alert__description {
  margin: 0;
}

.yok-alert__title {
  min-height: 24px;
  display: flex;
  align-items: center;
  font-size: 14px;
  line-height: 1.4;
}

.yok-alert__description {
  color: var(--yok-color-textMuted);
  line-height: 1.6;
}

.yok-alert__action {
  display: flex;
  align-items: center;
  align-self: center;
  flex: 0 0 auto;
}

.yok-alert__close {
  border: 0;
  border-radius: var(--yok-radius-sm);
  background: transparent;
  color: currentColor;
  cursor: pointer;
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  min-width: 28px;
  min-height: 28px;
  padding: 0 var(--yok-space-2);
}

.yok-alert--info {
  color: var(--yok-color-primary);
}

.yok-alert--success {
  color: var(--yok-color-success);
}

.yok-alert--warning {
  color: var(--yok-color-warning);
}

.yok-alert--danger {
  color: var(--yok-color-danger);
}

.yok-alert--soft {
  border-color: color-mix(in srgb, currentColor 22%, var(--yok-color-border));
  background: color-mix(in srgb, currentColor 8%, var(--yok-color-surface));
}

.yok-alert--outline {
  border-color: color-mix(in srgb, currentColor 42%, var(--yok-color-border));
  background: var(--yok-color-surface);
}

.yok-alert--solid {
  border-color: transparent;
  background: color-mix(in srgb, currentColor 24%, var(--yok-color-text));
}

.yok-alert--solid .yok-alert__icon,
.yok-alert--solid .yok-alert__content,
.yok-alert--solid .yok-alert__close,
.yok-alert--solid .yok-alert__action {
  color: var(--yok-color-surface);
}

.yok-alert--solid .yok-alert__description {
  color: var(--yok-color-surface);
}

.yok-alert--sm {
  padding: var(--yok-space-3);
}

.yok-alert--sm .yok-alert__icon {
  width: 20px;
  height: 20px;
  font-size: 12px;
}

.yok-alert--sm .yok-alert__title,
.yok-alert--sm .yok-alert__description {
  font-size: 13px;
}

.yok-alert--lg {
  padding: var(--yok-space-5);
}

.yok-alert--lg .yok-alert__icon {
  width: 30px;
  height: 30px;
  font-size: 15px;
}

.yok-alert--lg .yok-alert__title {
  font-size: 16px;
}

.yok-alert--banner {
  border-right: 0;
  border-left: 0;
  border-radius: 0;
}

@media (pointer: coarse) {
  .yok-alert__close { min-width: 44px; min-height: 44px; }
}
</style>
