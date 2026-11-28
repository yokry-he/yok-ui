<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useYokConfig, type YokConfigSize } from '../config-provider'

defineOptions({
  name: 'YInput'
})

interface Props {
  id?: string
  modelValue?: string
  type?: 'text' | 'search' | 'password' | 'email' | 'url' | 'tel'
  label?: string
  placeholder?: string
  prefixText?: string
  suffixText?: string
  showPassword?: boolean
  clearable?: boolean
  showCount?: boolean
  maxlength?: number
  autocomplete?: string
  ariaLabel?: string
  error?: string
  invalid?: boolean
  ariaDescribedby?: string
  disabled?: boolean
  size?: YokConfigSize
}

const props = withDefaults(defineProps<Props>(), {
  id: '',
  modelValue: '',
  type: 'text',
  label: '',
  placeholder: '',
  prefixText: '',
  suffixText: '',
  showPassword: false,
  clearable: false,
  showCount: false,
  maxlength: undefined,
  autocomplete: '',
  ariaLabel: '',
  error: '',
  invalid: false,
  ariaDescribedby: '',
  disabled: false
})

const yokConfig = useYokConfig()
const generatedId = useId()
const controlId = computed(() => props.id || generatedId)
const inputRef = ref<HTMLInputElement>()
const passwordVisible = ref(false)
const resolvedSize = computed(() => props.size ?? yokConfig.size.value)
const hasInvalidState = computed(() => Boolean(props.error || props.invalid))
const currentLength = computed(() => props.modelValue.length)
const showClearButton = computed(() => props.clearable && !props.disabled && props.modelValue.length > 0)
const showPasswordButton = computed(() => props.type === 'password' && props.showPassword && !props.disabled)
const resolvedInputType = computed(() => showPasswordButton.value && passwordVisible.value ? 'text' : props.type)
const describedby = computed(() => [props.ariaDescribedby, props.error ? controlId.value + '-error' : ''].filter(Boolean).join(' ') || undefined)
const hasAffix = computed(() => Boolean(props.prefixText || props.suffixText || props.showCount || showClearButton.value || showPasswordButton.value))
const inputAriaLabel = computed(() => props.ariaLabel || (!props.id ? props.label : '') || undefined)
const passwordToggleLabel = computed(() => yokConfig.t(
  passwordVisible.value ? 'input.hidePassword' : 'input.showPassword'
))
const passwordToggleText = computed(() => yokConfig.t(
  passwordVisible.value ? 'input.hidePasswordText' : 'input.showPasswordText'
))

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
  clear: []
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

// 使用原生 v-model 的组合输入处理，候选词确认后再通知筛选和校验逻辑。
const value = computed({
  get: () => props.modelValue,
  set: (next: string) => emit('update:modelValue', next)
})

function commitValue(event: Event) {
  emit('change', (event.target as HTMLInputElement).value)
}

function clearValue() {
  emit('update:modelValue', '')
  emit('change', '')
  emit('clear')
  inputRef.value?.focus()
}

function togglePasswordVisibility() {
  passwordVisible.value = !passwordVisible.value
}
</script>

<template>
  <div class="yok-input" :class="`yok-input--${resolvedSize}`">
    <label v-if="label" class="yok-input__label" :for="controlId">{{ label }}</label>
    <span class="yok-input__field" :class="{ 'yok-input__field--invalid': hasInvalidState, 'yok-input__field--affix': hasAffix }">
      <span v-if="prefixText" class="yok-input__prefix" aria-hidden="true">{{ prefixText }}</span>
      <input
        ref="inputRef"
        :id="controlId"
        class="yok-input__control yok-focus-ring"
        :type="resolvedInputType"
        v-model="value"
        :placeholder="placeholder"
        :maxlength="maxlength"
        :autocomplete="autocomplete || undefined"
        :disabled="disabled"
        :aria-label="inputAriaLabel"
        :aria-invalid="hasInvalidState ? 'true' : 'false'"
        :aria-describedby="describedby"
        @change="commitValue"
        @focus="$emit('focus', $event)"
        @blur="$emit('blur', $event)"
      />
      <span v-if="showCount" class="yok-input__count" aria-live="polite">
        {{ currentLength }}<template v-if="maxlength">/{{ maxlength }}</template>
      </span>
      <button
        v-if="showPasswordButton"
        class="yok-input__password-toggle yok-focus-ring"
        type="button"
        :aria-label="passwordToggleLabel"
        :aria-pressed="passwordVisible ? 'true' : 'false'"
        @click="togglePasswordVisibility"
      >
        {{ passwordToggleText }}
      </button>
      <button
        v-if="showClearButton"
        class="yok-input__clear yok-focus-ring"
        type="button"
        :aria-label="yokConfig.t('input.clear')"
        @click="clearValue"
      >
        x
      </button>
      <span v-if="suffixText" class="yok-input__suffix" aria-hidden="true">{{ suffixText }}</span>
    </span>
    <span v-if="error" :id="controlId + '-error'" class="yok-input__error" role="alert">{{ error }}</span>
  </div>
</template>

<style scoped>
.yok-input {
  display: grid;
  gap: var(--yok-space-2);
  color: var(--yok-color-text);
}

.yok-input__label {
  font-size: 13px;
  font-weight: 650;
}

.yok-input__field {
  display: flex;
  align-items: center;
  width: 100%;
  border: 1px solid var(--yok-color-border);
  border-radius: var(--yok-semantic-control-radius, var(--yok-radius-md));
  background-color: var(--yok-color-surface);
  color: var(--yok-color-text);
  overflow: hidden;
  background-image: var(--yok-semantic-surface-image, none);
}

.yok-input__field:focus-within {
  box-shadow: var(--yok-semantic-focus-halo, none);
  outline: var(--yok-semantic-focus-ring-width, 2px) solid var(--yok-semantic-focus-ring-color, var(--yok-color-primary));
  outline-offset: 2px;
}

.yok-input__field--invalid {
  border-color: var(--yok-color-danger);
}

.yok-input__control {
  flex: 1 1 0%;
  min-width: 0;
  width: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--yok-color-text);
  padding: 0 var(--yok-space-3);
}

.yok-input__control:disabled {
  cursor: not-allowed;
  color: var(--yok-color-textMuted);
}

.yok-input__prefix,
.yok-input__suffix,
.yok-input__count {
  color: var(--yok-color-textMuted);
  font-size: 13px;
  white-space: nowrap;
}

.yok-input__prefix {
  padding-left: var(--yok-space-3);
}

.yok-input__suffix,
.yok-input__count {
  padding-right: var(--yok-space-3);
}

.yok-input__clear,
.yok-input__password-toggle {
  flex: none;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--yok-color-textMuted);
  cursor: pointer;
}

.yok-input__clear {
  font-size: 18px;
  line-height: 1;
}

.yok-input__password-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  padding: 0 var(--yok-space-2);
  font-size: 12px;
  font-weight: 700;
}

.yok-input__clear:hover,
.yok-input__password-toggle:hover {
  background: color-mix(in srgb, var(--yok-color-primary) 10%, transparent);
  color: var(--yok-semantic-text-link, var(--yok-color-primary));
}

.yok-input--sm .yok-input__field {
  min-height: 32px;
}

.yok-input--sm .yok-input__control {
  flex: 1 1 0%;
  font-size: 13px;
}

.yok-input--md .yok-input__field {
  min-height: var(--yok-semantic-control-min-height, 38px);
}

.yok-input--md .yok-input__control {
  flex: 1 1 0%;
  font-size: 14px;
}

.yok-input--lg .yok-input__field {
  min-height: 44px;
}

.yok-input--lg .yok-input__control {
  flex: 1 1 0%;
  font-size: 15px;
}

.yok-input:has(.yok-input__control:disabled) .yok-input__field {
  background: color-mix(in srgb, var(--yok-color-border) 28%, var(--yok-color-surface));
  opacity: 0.72;
}

.yok-input__error {
  color: var(--yok-color-danger);
  font-size: 12px;
}
</style>
