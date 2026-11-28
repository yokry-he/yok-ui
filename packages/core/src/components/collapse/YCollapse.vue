<script setup lang="ts">
import { useId } from 'vue'
import YInternalIcon from '../_internal/YInternalIcon.vue'

const groupId = useId()

interface CollapseItem {
  label: string
  value: string
  content?: string
  disabled?: boolean
}

defineOptions({
  name: 'YCollapse'
})

const props = withDefaults(defineProps<{
  items: CollapseItem[]
  modelValue?: string[]
  accordion?: boolean
}>(), {
  modelValue: () => [],
  accordion: false
})

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
  change: [value: string[]]
}>()

function isOpen(value: string) {
  return props.modelValue.includes(value)
}

function toggle(item: CollapseItem) {
  if (item.disabled) {
    return
  }

  const nextValue = isOpen(item.value)
    ? props.modelValue.filter((value) => value !== item.value)
    : props.accordion
      ? [item.value]
      : [...props.modelValue, item.value]

  emit('update:modelValue', nextValue)
  emit('change', nextValue)
}
</script>

<template>
  <div class="yok-collapse">
    <section v-for="(item, index) in items" :key="item.value" class="yok-collapse__item">
      <button
        class="yok-collapse__trigger yok-focus-ring"
        type="button"
        :disabled="item.disabled"
        :aria-expanded="isOpen(item.value)"
        :aria-controls="`${groupId}-panel-${index}`"
        @click="toggle(item)"
      >
        <span class="yok-collapse__label">
          <slot :name="`label-${item.value}`" :item="item">{{ item.label }}</slot>
        </span>
        <span class="yok-collapse__indicator" aria-hidden="true"><YInternalIcon :name="isOpen(item.value) ? 'minus' : 'plus'" /></span>
      </button>
      <div
        v-show="isOpen(item.value)"
        :id="`${groupId}-panel-${index}`"
        class="yok-collapse__panel"
      >
        <slot :name="`panel-${item.value}`" :item="item">{{ item.content }}</slot>
      </div>
    </section>
  </div>
</template>

<style scoped>
.yok-collapse {
  overflow: hidden;
  border: 1px solid var(--yok-color-border);
  border-radius: var(--yok-radius-lg);
  background: var(--yok-color-surface);
}

.yok-collapse__item + .yok-collapse__item {
  border-top: 1px solid var(--yok-color-border);
}

.yok-collapse__trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 48px;
  border: 0;
  background: transparent;
  color: var(--yok-color-text);
  cursor: pointer;
  font: inherit;
  font-weight: 750;
  text-align: left;
  padding: 0 var(--yok-space-4);
}

.yok-collapse__label,
.yok-collapse__panel {
  min-width: 0;
  overflow-wrap: anywhere;
}

.yok-collapse__indicator {
  display: grid;
  place-items: center;
  flex: 0 0 20px;
  height: 20px;
}

.yok-collapse__trigger[aria-expanded="true"] {
  background: var(--yok-semantic-action-selected-background, var(--yok-color-surfaceMuted));
  color: var(--yok-semantic-action-selected-text, var(--yok-color-text));
}

.yok-collapse__trigger:focus-visible { outline-offset: -3px; }

.yok-collapse__trigger:disabled {
  cursor: not-allowed;
  opacity: 0.56;
}

.yok-collapse__panel {
  color: var(--yok-color-textMuted);
  line-height: 1.7;
  padding: var(--yok-space-3) var(--yok-space-4);
}
</style>
