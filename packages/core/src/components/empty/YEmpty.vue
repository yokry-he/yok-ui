<script setup lang="ts">
defineOptions({
  name: 'YEmpty'
})

interface Props {
  title: string
  description?: string
}

withDefaults(defineProps<Props>(), {
  description: ''
})
</script>

<template>
  <section class="yok-empty">
    <div class="yok-empty__mark" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
        <path d="M3 14l4-9h10l4 9v5H3z M3 14h5l2 2h4l2-2h5" />
      </svg>
    </div>
    <h3 class="yok-empty__title">{{ title }}</h3>
    <p v-if="description" class="yok-empty__description">{{ description }}</p>
    <div v-if="$slots.action || $slots.default" class="yok-empty__action">
      <slot name="action">
        <slot />
      </slot>
    </div>
  </section>
</template>

<style scoped>
.yok-empty {
  display: grid;
  justify-items: center;
  gap: var(--yok-space-2);
  padding: var(--yok-space-6);
  text-align: center;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--yok-color-text);
}

.yok-empty__mark {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: var(--yok-radius-lg);
  background: var(--yok-color-primarySoft);
  color: var(--yok-color-primary);
  font-size: 24px;
  font-weight: 700;
}

.yok-empty__title {
  margin: 0;
  font-size: 16px;
}

.yok-empty__description {
  margin: 0;
  color: var(--yok-color-textMuted);
}
</style>
