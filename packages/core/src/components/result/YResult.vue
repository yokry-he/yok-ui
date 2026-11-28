<script setup lang="ts">
import { computed } from 'vue'
import YInternalIcon from '../_internal/YInternalIcon.vue'
import { useYokConfig } from '../config-provider'

defineOptions({
  name: 'YResult'
})

export type YResultStatus = 'success' | 'info' | 'warning' | 'danger' | '403' | '404' | '500'

interface Props {
  status?: YResultStatus
  title?: string
  subtitle?: string
  ariaLabel?: string
}

const props = withDefaults(defineProps<Props>(), {
  status: 'info',
  title: '',
  subtitle: '',
  ariaLabel: ''
})

const statusMeta: Record<YResultStatus, { icon: string; tone: 'success' | 'info' | 'warning' | 'danger' }> = {
  success: {
    icon: '',
    tone: 'success'
  },
  info: {
    icon: 'i',
    tone: 'info'
  },
  warning: {
    icon: '!',
    tone: 'warning'
  },
  danger: {
    icon: '',
    tone: 'danger'
  },
  '403': {
    icon: '403',
    tone: 'warning'
  },
  '404': {
    icon: '404',
    tone: 'info'
  },
  '500': {
    icon: '500',
    tone: 'danger'
  }
}

const yokConfig = useYokConfig()
const meta = computed(() => statusMeta[props.status])
const statusIconNames = {
  success: 'check',
  info: 'info',
  warning: 'warning',
  danger: 'error'
} as const
const resolvedStatusIconName = computed(() =>
  props.status in statusIconNames
    ? statusIconNames[props.status as keyof typeof statusIconNames]
    : ''
)
const resolvedAriaLabel = computed(() => props.ariaLabel || yokConfig.t('result.ariaLabel'))
const displayTitle = computed(() => props.title || yokConfig.t(`result.${props.status}.title`))
const displaySubtitle = computed(() => props.subtitle || yokConfig.t(`result.${props.status}.subtitle`))
</script>

<template>
  <section
    class="yok-result"
    :class="`yok-result--${meta.tone}`"
    :aria-label="resolvedAriaLabel"
  >
    <div class="yok-result__icon" aria-hidden="true">
      <slot name="icon">
        <YInternalIcon v-if="resolvedStatusIconName" :name="resolvedStatusIconName" />
        <template v-else>{{ meta.icon }}</template>
      </slot>
    </div>
    <div class="yok-result__content">
      <h3 class="yok-result__title">{{ displayTitle }}</h3>
      <p v-if="displaySubtitle" class="yok-result__subtitle">{{ displaySubtitle }}</p>
      <div v-if="$slots.extra || $slots.default" class="yok-result__extra">
        <slot name="extra">
          <slot />
        </slot>
      </div>
    </div>
  </section>
</template>

<style scoped>
.yok-result {
  --yok-result-accent: var(--yok-color-primary);
  --yok-result-soft: color-mix(in srgb, var(--yok-result-accent) 10%, var(--yok-color-surface));

  display: grid;
  justify-items: center;
  gap: var(--yok-space-4);
  min-width: 0;
  border: 1px solid color-mix(in srgb, var(--yok-result-accent) 22%, var(--yok-color-border));
  border-radius: var(--yok-radius-xl);
  background:
    radial-gradient(circle at top, color-mix(in srgb, var(--yok-result-accent) 12%, transparent), transparent 36%),
    var(--yok-color-surface);
  box-shadow: var(--yok-shadow-soft);
  color: var(--yok-color-text);
  padding: var(--yok-space-6);
  text-align: center;
}

.yok-result__icon {
  display: grid;
  width: 68px;
  height: 68px;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--yok-result-accent) 28%, var(--yok-color-border));
  border-radius: var(--yok-radius-xl);
  background: var(--yok-result-soft);
  color: var(--yok-result-accent);
  font-size: 28px;
  font-weight: 850;
  line-height: 1;
  box-shadow: 0 12px 28px color-mix(in srgb, var(--yok-result-accent) 12%, transparent);
}

.yok-result__content {
  width: 100%;
  container-type: inline-size;
  display: grid;
  justify-items: center;
  gap: var(--yok-space-2);
  max-width: min(100%, 560px);
  overflow-wrap: anywhere;
  min-width: 0;
}

.yok-result__title,
.yok-result__subtitle {
  margin: 0;
}

.yok-result__title {
  color: var(--yok-color-text);
  font-size: clamp(22px, 5cqi, 30px);
  line-height: 1.18;
  letter-spacing: 0;
}

.yok-result__subtitle {
  color: var(--yok-color-textMuted);
  line-height: 1.7;
}

.yok-result__extra {
  max-width: 100%;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--yok-space-2);
  margin-top: var(--yok-space-2);
}

.yok-result--success {
  --yok-result-accent: var(--yok-color-success);
}

.yok-result--info {
  --yok-result-accent: var(--yok-color-primary);
}

.yok-result--warning {
  --yok-result-accent: var(--yok-color-warning);
}

.yok-result--danger {
  --yok-result-accent: var(--yok-color-danger);
}

@media (max-width: 640px) {
  .yok-result {
    padding: var(--yok-space-5) var(--yok-space-4);
  }

  .yok-result__icon {
    width: 58px;
    height: 58px;
    font-size: 24px;
  }
}
</style>
