<script setup lang="ts">
defineOptions({
  name: 'YTag'
})

interface Props {
  tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info'
}

withDefaults(defineProps<Props>(), {
  tone: 'neutral'
})
</script>

<template>
  <span class="yok-tag" :class="`yok-tag--${tone}`">
    <slot />
  </span>
</template>

<style scoped>
.yok-tag {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  gap: .4em;
  border-radius: var(--yok-primitive-radius-round, 999px);
  padding: 0 var(--yok-space-2);
  font-size: 12px;
  font-weight: 650;
  background: var(--yok-components-tag-neutral-background, var(--yok-color-surfaceMuted));
  color: var(--yok-components-tag-neutral-text, var(--yok-color-text));
}

.yok-tag--brand {
  background: var(--yok-semantic-action-selected-background, var(--yok-color-primarySoft));
  color: var(--yok-semantic-action-selected-text, var(--yok-semantic-text-link, var(--yok-color-primary)));
}

/* 语义状态用点标与文字共同标识，普通分类标签维持简洁。 */
.yok-tag:is(.yok-tag--success, .yok-tag--warning, .yok-tag--danger, .yok-tag--info)::before {
  content: '';
  width: .45em;
  height: .45em;
  flex: none;
  border-radius: 50%;
  background: currentColor;
}
.yok-tag--success {
  color: var(--yok-semantic-status-success, var(--yok-color-success));
  background: color-mix(in srgb, currentColor 12%, var(--yok-color-surface));
}

.yok-tag--warning {
  color: var(--yok-semantic-status-warning, var(--yok-color-warning));
  background: color-mix(in srgb, currentColor 12%, var(--yok-color-surface));
}

.yok-tag--danger {
  color: var(--yok-semantic-status-danger, var(--yok-color-danger));
  background: color-mix(in srgb, currentColor 12%, var(--yok-color-surface));
}

.yok-tag--info {
  color: var(--yok-semantic-status-info, var(--yok-color-primary));
  background: color-mix(in srgb, currentColor 12%, var(--yok-color-surface));
}
</style>
