<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useDismissableLayer } from '../../composables/useDismissableLayer'
import { useYokTeleportTarget, type YTeleportTarget } from '../../composables/useTeleportTarget'
import { useFloatingLayer } from '../../composables/useFloatingLayer'
import YInternalIcon from '../_internal/YInternalIcon.vue'
import { useYokConfig, type YokConfigSize } from '../config-provider'

defineOptions({
  name: 'YSelect'
})

export interface YSelectOption {
  label: string
  value: string
  group?: string
  disabled?: boolean
}

export type YSelectSize = 'small' | 'medium' | 'large'
export type YSelectValue = string | string[]
export type YSelectRemoteMethod = (query: string) => YSelectOption[] | Promise<YSelectOption[]>

const selectSizeByConfig: Record<YokConfigSize, YSelectSize> = {
  sm: 'small',
  md: 'medium',
  lg: 'large'
}

interface Props {
  teleportTo?: YTeleportTarget
  id?: string
  modelValue?: YSelectValue
  options: YSelectOption[]
  label?: string
  ariaLabel?: string
  placeholder?: string
  error?: string
  invalid?: boolean
  ariaDescribedby?: string
  disabled?: boolean
  clearable?: boolean
  multiple?: boolean
  collapseTags?: boolean
  maxCollapseTags?: number
  filterable?: boolean
  allowCreate?: boolean
  virtualized?: boolean
  virtualHeight?: number
  virtualItemHeight?: number
  virtualOverscan?: number
  loading?: boolean
  loadingText?: string
  remoteMethod?: YSelectRemoteMethod
  remoteErrorText?: string
  searchPlaceholder?: string
  emptyText?: string
  size?: YSelectSize
}

const props = withDefaults(defineProps<Props>(), {
  id: '',
  modelValue: '',
  label: '',
  ariaLabel: '',
  placeholder: '',
  error: '',
  invalid: false,
  ariaDescribedby: '',
  disabled: false,
  clearable: false,
  multiple: false,
  collapseTags: false,
  maxCollapseTags: 1,
  filterable: false,
  allowCreate: false,
  virtualized: false,
  virtualHeight: 220,
  virtualItemHeight: 36,
  virtualOverscan: 4,
  loading: false,
  loadingText: '',
  remoteErrorText: '',
  searchPlaceholder: '',
  emptyText: ''
})

const emit = defineEmits<{
  'update:modelValue': [value: YSelectValue]
  change: [value: YSelectValue]
  clear: []
  remove: [value: string]
  visibleChange: [open: boolean]
  search: [query: string]
}>()

const generatedId = useId()
const yokConfig = useYokConfig()
const teleportTarget = useYokTeleportTarget(() => props.teleportTo, null)
const open = ref(false)
const triggerRef = ref<HTMLElement | null>(null)
const listboxRef = ref<HTMLElement | null>(null)
const optionListboxRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
const activeOptionIndex = ref<number | null>(null)
const pendingActiveTarget = ref<'selected' | 'first' | 'last' | null>(null)
const query = ref('')
const listboxScrollTop = ref(0)
const remoteOptions = ref<YSelectOption[]>([])
const remoteLoading = ref(false)
const remoteError = ref(false)
let remoteRequestId = 0
const createOptionIndex = -1

const fieldId = computed(() => props.id || `yok-select-${generatedId}`)
const resolvedSize = computed(() => props.size ?? selectSizeByConfig[yokConfig.size.value])
const resolvedDensity = computed(() => yokConfig.density.value)
const resolvedPlaceholder = computed(() => props.placeholder || yokConfig.t('select.placeholder'))
const resolvedLoadingText = computed(() => props.loadingText || yokConfig.t('select.loading'))
const resolvedRemoteErrorText = computed(() => props.remoteErrorText || yokConfig.t('select.remoteError'))
const resolvedSearchPlaceholder = computed(() => props.searchPlaceholder || yokConfig.t('select.searchPlaceholder'))
const resolvedEmptyText = computed(() => props.emptyText || yokConfig.t('select.empty'))
const labelId = computed(() => `${fieldId.value}-label`)
const listboxId = computed(() => `${fieldId.value}-listbox`)
const selectedValues = computed(() =>
  props.multiple
    ? Array.isArray(props.modelValue)
      ? props.modelValue
      : props.modelValue
        ? [props.modelValue]
        : []
    : []
)
const hasActiveRemoteQuery = computed(() => Boolean(props.remoteMethod && query.value.trim()))
const sourceOptions = computed(() => hasActiveRemoteQuery.value ? remoteOptions.value : props.options)
const lookupOptions = computed(() => [...props.options, ...remoteOptions.value])
const isLoading = computed(() => props.loading || remoteLoading.value)
const emptyStatusText = computed(() => remoteError.value ? resolvedRemoteErrorText.value : resolvedEmptyText.value)
const selectedOption = computed(() =>
  props.multiple
    ? lookupOptions.value.find((option) => selectedValues.value.includes(option.value))
    : lookupOptions.value.find((option) => option.value === props.modelValue) ||
      (props.allowCreate && typeof props.modelValue === 'string' && props.modelValue
        ? { label: props.modelValue, value: props.modelValue }
        : undefined)
)
const selectedOptions = computed(() =>
  selectedValues.value.map((value) =>
    lookupOptions.value.find((option) => option.value === value) ||
    (props.allowCreate ? { label: value, value } : undefined)
  ).filter((option): option is YSelectOption => Boolean(option))
)
const visibleSelectedOptions = computed(() => {
  if (!props.multiple || !props.collapseTags) {
    return selectedOptions.value
  }

  return selectedOptions.value.slice(0, Math.max(1, props.maxCollapseTags))
})
const collapsedSelectedCount = computed(() =>
  props.multiple && props.collapseTags
    ? Math.max(0, selectedOptions.value.length - visibleSelectedOptions.value.length)
    : 0
)
const filteredOptions = computed(() => {
  const normalizedQuery = query.value.trim().toLowerCase()

  if (!props.filterable || !normalizedQuery || hasActiveRemoteQuery.value) {
    return sourceOptions.value.map((option, index) => ({ option, index }))
  }

  return sourceOptions.value
    .map((option, index) => ({ option, index }))
    .filter(({ option }) => option.label.toLowerCase().includes(normalizedQuery))
})
const createOption = computed<YSelectOption | null>(() => {
  const normalizedQuery = query.value.trim()

  if (!props.filterable || !props.allowCreate || !normalizedQuery || isLoading.value || remoteError.value) {
    return null
  }

  const normalizedLower = normalizedQuery.toLowerCase()
  const hasExistingOption = sourceOptions.value.some((option) =>
    option.label.toLowerCase() === normalizedLower ||
    option.value.toLowerCase() === normalizedLower
  )

  if (hasExistingOption) {
    return null
  }

  return { label: normalizedQuery, value: normalizedQuery }
})
const filteredOptionGroups = computed(() => {
  const groups: Array<{ key: string; label: string; items: Array<{ option: YSelectOption; index: number }> }> = []
  const groupIndexes = new Map<string, number>()

  for (const item of filteredOptions.value) {
    const label = item.option.group || ''
    const key = label || '__ungrouped'
    const existingIndex = groupIndexes.get(key)

    if (existingIndex === undefined) {
      groupIndexes.set(key, groups.length)
      groups.push({ key, label, items: [item] })
      continue
    }

    groups[existingIndex].items.push(item)
  }

  return groups
})
const hasGroupedOptions = computed(() => filteredOptions.value.some(({ option }) => Boolean(option.group)))
const canVirtualizeOptions = computed(() =>
  props.virtualized &&
  !isLoading.value &&
  !hasGroupedOptions.value &&
  !createOption.value
)
const normalizedVirtualHeight = computed(() => Math.max(1, props.virtualHeight))
const normalizedVirtualItemHeight = computed(() => Math.max(1, props.virtualItemHeight))
const normalizedVirtualOverscan = computed(() => Math.max(0, props.virtualOverscan))
const virtualVisibleCount = computed(() => Math.ceil(normalizedVirtualHeight.value / normalizedVirtualItemHeight.value))
const virtualRange = computed(() => {
  const total = filteredOptions.value.length

  if (!canVirtualizeOptions.value || total === 0) {
    return { start: 0, end: total }
  }

  const baseStart = Math.floor(listboxScrollTop.value / normalizedVirtualItemHeight.value)
  const start = Math.max(0, baseStart - normalizedVirtualOverscan.value)
  const end = Math.min(total, baseStart + virtualVisibleCount.value + normalizedVirtualOverscan.value)

  return { start, end }
})
const renderedOptions = computed(() =>
  canVirtualizeOptions.value
    ? filteredOptions.value.slice(virtualRange.value.start, virtualRange.value.end)
    : filteredOptions.value
)
const virtualSpacerStyle = computed(() => ({
  height: `${filteredOptions.value.length * normalizedVirtualItemHeight.value}px`
}))
const virtualTrackStyle = computed(() => ({
  transform: `translateY(${virtualRange.value.start * normalizedVirtualItemHeight.value}px)`
}))
const virtualOptionStyle = computed(() => ({
  height: `${normalizedVirtualItemHeight.value}px`,
  minHeight: `${normalizedVirtualItemHeight.value}px`
}))
const listboxStyle = computed(() =>
  canVirtualizeOptions.value
    ? { height: `${normalizedVirtualHeight.value}px` }
    : undefined
)
const hasSelection = computed(() =>
  props.multiple ? selectedValues.value.length > 0 : Boolean(selectedOption.value)
)
const displayText = computed(() => selectedOption.value?.label || resolvedPlaceholder.value)
const collapsedSelectedLabel = computed(() => yokConfig.t(
  collapsedSelectedCount.value === 1 ? 'select.moreSelected.one' : 'select.moreSelected.other',
  { count: collapsedSelectedCount.value }
))
const hasInvalidState = computed(() => Boolean(props.error) || props.invalid)
const describedBy = computed(() => props.ariaDescribedby || undefined)
const enabledOptions = computed(() =>
  isLoading.value
    ? []
    : [
        ...filteredOptions.value.filter(({ option }) => !option.disabled),
        ...(createOption.value ? [{ option: createOption.value, index: createOptionIndex }] : [])
      ]
)
const activeOption = computed(() => enabledOptions.value.find(({ index }) => index === activeOptionIndex.value))
const activeOptionId = computed(() => {
  if (!activeOption.value) {
    return undefined
  }

  return activeOption.value.index === createOptionIndex
    ? `${fieldId.value}-option-create`
    : `${fieldId.value}-option-${activeOption.value.option.value}`
})
const { floatingStyles } = useFloatingLayer(triggerRef, listboxRef, {
  open,
  placement: computed(() => 'bottom-start'),
  offset: 6,
  matchReferenceWidth: true
})

function setOpen(value: boolean) {
  if (props.disabled) {
    return
  }

  open.value = value
}

function focusTrigger() {
  void nextTick(() => triggerRef.value?.focus())
}

function focusActiveHost() {
  void nextTick(() => {
    if (props.filterable) {
      searchRef.value?.focus()
      return
    }

    triggerRef.value?.focus()
  })
}

function ensureActiveOptionVisible(index: number) {
  void nextTick(() => {
    if (canVirtualizeOptions.value && index !== createOptionIndex && optionListboxRef.value) {
      const position = filteredOptions.value.findIndex((item) => item.index === index)

      if (position >= 0) {
        const viewport = optionListboxRef.value
        const itemTop = position * normalizedVirtualItemHeight.value
        const itemBottom = itemTop + normalizedVirtualItemHeight.value
        const viewportBottom = viewport.scrollTop + normalizedVirtualHeight.value

        if (itemTop < viewport.scrollTop) {
          viewport.scrollTop = itemTop
          listboxScrollTop.value = itemTop
        } else if (itemBottom > viewportBottom) {
          const nextScrollTop = itemBottom - normalizedVirtualHeight.value
          viewport.scrollTop = nextScrollTop
          listboxScrollTop.value = nextScrollTop
        }
      }
    }

    void nextTick(() => {
      const element = activeOptionId.value ? document.getElementById(activeOptionId.value) : null
      element?.scrollIntoView?.({ block: 'nearest' })
    })
  })
}

function setActiveOption(index: number | null) {
  if (index !== null && !enabledOptions.value.some((item) => item.index === index)) {
    return
  }

  activeOptionIndex.value = index
  if (index !== null) {
    const virtualOptionIsRendered = renderedOptions.value.some((item) => item.index === index)
    if (!canVirtualizeOptions.value || !virtualOptionIsRendered) {
      ensureActiveOptionVisible(index)
    }
  }
}

function activateTarget(target: 'selected' | 'first' | 'last') {
  if (enabledOptions.value.length === 0) {
    setActiveOption(null)
    return
  }

  if (target === 'last') {
    setActiveOption(enabledOptions.value.at(-1)?.index ?? null)
    return
  }

  if (target === 'selected') {
    const selected = enabledOptions.value.find(({ option }) => isOptionSelected(option))
    if (selected) {
      setActiveOption(selected.index)
      return
    }
  }

  setActiveOption(enabledOptions.value[0]?.index ?? null)
}

function moveActiveOption(direction: 1 | -1) {
  const options = enabledOptions.value
  if (options.length === 0) {
    setActiveOption(null)
    return
  }

  const currentPosition = options.findIndex(({ index }) => index === activeOptionIndex.value)
  const nextPosition = currentPosition === -1
    ? direction === 1 ? 0 : options.length - 1
    : Math.min(Math.max(0, currentPosition + direction), options.length - 1)

  setActiveOption(options[nextPosition]?.index ?? null)
}

function openAndActivate(target: 'selected' | 'first' | 'last' = 'selected') {
  pendingActiveTarget.value = target
  setOpen(true)
}

function closeAndFocusTrigger() {
  setOpen(false)
  focusTrigger()
}

const { layerStyle } = useDismissableLayer({
  open,
  reference: triggerRef,
  floating: listboxRef,
  onDismiss: closeAndFocusTrigger
})

function isOptionSelected(option: YSelectOption) {
  return props.multiple ? selectedValues.value.includes(option.value) : option.value === props.modelValue
}

function emitClearedValue() {
  const nextValue = props.multiple ? [] : ''
  emit('update:modelValue', nextValue)
  emit('change', nextValue)
}

function clearSelection(event?: MouseEvent) {
  event?.preventDefault()
  event?.stopPropagation()
  if (props.disabled || !hasSelection.value) {
    return
  }

  emitClearedValue()
  emit('clear')
  setOpen(false)
  focusTrigger()
}

function removeOption(option: YSelectOption, event?: MouseEvent) {
  event?.preventDefault()
  event?.stopPropagation()
  if (props.disabled || option.disabled || !props.multiple) {
    return
  }

  const nextValue = selectedValues.value.filter((value) => value !== option.value)
  emit('update:modelValue', nextValue)
  emit('change', nextValue)
  emit('remove', option.value)
}

function selectOption(option: YSelectOption) {
  if (option.disabled) {
    return
  }

  if (props.multiple) {
    const nextValue = selectedValues.value.includes(option.value)
      ? selectedValues.value.filter((value) => value !== option.value)
      : [...selectedValues.value, option.value]
    emit('update:modelValue', nextValue)
    emit('change', nextValue)
    if (selectedValues.value.includes(option.value)) {
      emit('remove', option.value)
    }
    query.value = ''
    focusActiveHost()
    return
  }

  emit('update:modelValue', option.value)
  emit('change', option.value)
  setOpen(false)
  query.value = ''
  focusTrigger()
}

function handleSearchKeydown(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) {
    event.stopPropagation()
    return
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    event.stopPropagation()
    moveActiveOption(1)
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    event.stopPropagation()
    moveActiveOption(-1)
    return
  }

  if (event.key === 'Enter') {
    if (activeOption.value) {
      event.preventDefault()
      event.stopPropagation()
      selectOption(activeOption.value.option)
    }
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeAndFocusTrigger()
  }
}

function handleTriggerKeydown(event: KeyboardEvent) {
  if (['Enter', ' '].includes(event.key)) {
    event.preventDefault()
    if (!open.value) {
      openAndActivate('selected')
    } else if (activeOption.value) {
      selectOption(activeOption.value.option)
    }
    return
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    open.value ? moveActiveOption(1) : openAndActivate('selected')
    return
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault()
    open.value ? moveActiveOption(-1) : openAndActivate('last')
    return
  }

  if (event.key === 'Home' && open.value) {
    event.preventDefault()
    activateTarget('first')
    return
  }

  if (event.key === 'End' && open.value) {
    event.preventDefault()
    activateTarget('last')
    return
  }

  if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    event.stopPropagation()
    closeAndFocusTrigger()
  }
}

function handleListboxScroll(event: Event) {
  listboxScrollTop.value = (event.currentTarget as HTMLElement).scrollTop

  if (!canVirtualizeOptions.value) {
    return
  }

  const activeIsRendered = renderedOptions.value.some(({ index }) => index === activeOptionIndex.value)
  if (!activeIsRendered) {
    activeOptionIndex.value = renderedOptions.value.find(({ option }) => !option.disabled)?.index ?? null
  }
}

function resetVirtualScroll() {
  listboxScrollTop.value = 0
  if (optionListboxRef.value) {
    optionListboxRef.value.scrollTop = 0
  }
}

async function loadRemoteOptions(value: string) {
  const remoteMethod = props.remoteMethod

  if (!remoteMethod) {
    return
  }

  const requestId = ++remoteRequestId
  remoteError.value = false
  remoteLoading.value = true

  try {
    const nextOptions = await remoteMethod(value)

    if (requestId !== remoteRequestId) {
      return
    }

    remoteOptions.value = Array.isArray(nextOptions) ? nextOptions : []
  } catch {
    if (requestId !== remoteRequestId) {
      return
    }

    remoteOptions.value = []
    remoteError.value = true
  } finally {
    if (requestId === remoteRequestId) {
      remoteLoading.value = false
    }
  }
}

function resetRemoteOptions() {
  remoteRequestId += 1
  remoteLoading.value = false
  remoteError.value = false
  remoteOptions.value = []
}

watch(open, (isOpen) => {
  emit('visibleChange', isOpen)

  if (!isOpen) {
    activeOptionIndex.value = null
    pendingActiveTarget.value = null
    query.value = ''
    resetVirtualScroll()
    return
  }

  void nextTick(() => {
    resetVirtualScroll()
    activateTarget(pendingActiveTarget.value ?? 'selected')
    focusActiveHost()
  })
})

watch(query, (value) => {
  emit('search', value)
  resetVirtualScroll()

  void nextTick(() => activateTarget('first'))

  if (!props.remoteMethod) {
    return
  }

  if (!value.trim()) {
    resetRemoteOptions()
    return
  }

  void loadRemoteOptions(value)
})

watch(enabledOptions, (options) => {
  if (!open.value) {
    return
  }

  if (!options.some(({ index }) => index === activeOptionIndex.value)) {
    setActiveOption(options[0]?.index ?? null)
  }
})
</script>

<template>
  <div
    class="yok-select"
    :class="[
      `yok-select--${resolvedSize}`,
      `yok-select--${resolvedDensity}`,
      { 'yok-select--disabled': disabled, 'yok-select--multiple': multiple }
    ]"
  >
    <span v-if="label" :id="labelId" class="yok-select__label">{{ label }}</span>
    <div class="yok-select__control-wrap">
      <div
        :id="fieldId"
        ref="triggerRef"
        class="yok-select__control yok-focus-ring"
        role="combobox"
        :tabindex="disabled ? -1 : 0"
        aria-haspopup="listbox"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-controls="listboxId"
        :aria-activedescendant="open && !filterable ? activeOptionId : undefined"
        :aria-labelledby="label ? `${labelId} ${fieldId}` : undefined"
        :aria-label="label ? undefined : (ariaLabel || resolvedPlaceholder)"
        :aria-invalid="hasInvalidState ? 'true' : 'false'"
        :aria-disabled="disabled ? 'true' : 'false'"
        :aria-describedby="describedBy"
        @click="open ? closeAndFocusTrigger() : openAndActivate('selected')"
        @keydown="handleTriggerKeydown"
      >
        <span v-if="multiple && selectedOptions.length" class="yok-select__tags">
          <span v-for="option in visibleSelectedOptions" :key="option.value" class="yok-select__tag">
            <span class="yok-select__tag-label">{{ option.label }}</span>
            <button
              class="yok-select__tag-remove"
              type="button"
              tabindex="-1"
              :aria-label="yokConfig.t('select.removeOption', { label: option.label })"
              @click="removeOption(option, $event)"
            >
              <YInternalIcon name="close" />
            </button>
          </span>
          <span
            v-if="collapsedSelectedCount"
            class="yok-select__tag yok-select__tag-summary"
            :aria-label="collapsedSelectedLabel"
          >
            +{{ collapsedSelectedCount }}
          </span>
        </span>
        <span v-else class="yok-select__value" :class="{ 'yok-select__value--placeholder': !selectedOption }">
          {{ displayText }}
        </span>
        <span class="yok-select__chevron" aria-hidden="true">
          <YInternalIcon name="chevronDown" />
        </span>
      </div>
      <button
        v-if="clearable && hasSelection && !disabled"
        class="yok-select__clear yok-focus-ring"
        type="button"
        :aria-label="yokConfig.t('select.clear')"
        @click="clearSelection"
      >
        <YInternalIcon name="close" />
      </button>
    </div>
    <Teleport :to="teleportTarget ?? 'body'" :disabled="!teleportTarget">
    <Transition name="yok-floating-layer">
      <div
        v-if="open"
        ref="listboxRef"
        class="yok-select__panel"
        :class="[`yok-select--${resolvedSize}`, `yok-select--${resolvedDensity}`]"
        :style="[floatingStyles, layerStyle]"
      >
        <label v-if="filterable" class="yok-select__search">
          <span class="yok-select__search-label">{{ resolvedSearchPlaceholder }}</span>
          <input
            ref="searchRef"
            v-model="query"
            class="yok-select__search-input yok-focus-ring"
            type="search"
            role="searchbox"
            :placeholder="resolvedSearchPlaceholder"
            :aria-label="resolvedSearchPlaceholder"
            :aria-controls="listboxId"
            :aria-activedescendant="activeOptionId"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-haspopup="listbox"
            autocomplete="off"
            @keydown="handleSearchKeydown"
          >
        </label>
        <div
          :id="listboxId"
          ref="optionListboxRef"
          class="yok-select__listbox"
          :class="{
            'yok-select__listbox--with-search': filterable,
            'yok-select__listbox--virtualized': canVirtualizeOptions
          }"
          :style="listboxStyle"
          role="listbox"
          :data-virtualized="canVirtualizeOptions ? 'true' : undefined"
          :aria-setsize="canVirtualizeOptions ? filteredOptions.length : undefined"
          :aria-multiselectable="multiple ? 'true' : undefined"
          :aria-labelledby="label ? labelId : undefined"
          @scroll="handleListboxScroll"
        >
          <span v-if="isLoading" class="yok-select__empty yok-select__loading" role="status">{{ resolvedLoadingText }}</span>
          <template v-else-if="canVirtualizeOptions">
            <div v-if="filteredOptions.length" class="yok-select__virtual-spacer" :style="virtualSpacerStyle">
              <div class="yok-select__virtual-track" :style="virtualTrackStyle">
                <button
                  v-for="{ option, index } in renderedOptions"
                  :id="`${fieldId}-option-${option.value}`"
                  :key="option.value"
                  class="yok-select__option yok-focus-ring"
                  :class="{
                    'yok-select__option--active': activeOptionIndex === index,
                    'yok-select__option--selected': isOptionSelected(option)
                  }"
                  :style="virtualOptionStyle"
                  type="button"
                  role="option"
                  :aria-setsize="filteredOptions.length"
                  :aria-posinset="index + 1"
                  :aria-selected="isOptionSelected(option) ? 'true' : 'false'"
                  :aria-disabled="option.disabled ? 'true' : undefined"
                  :disabled="option.disabled"
                  tabindex="-1"
                  @click="selectOption(option)"
                  @pointermove="!option.disabled && setActiveOption(index)"
                >
                  <span>{{ option.label }}</span>
                  <span v-if="isOptionSelected(option)" class="yok-select__check" aria-hidden="true">
                    <YInternalIcon name="check" />
                  </span>
                </button>
              </div>
            </div>
            <span v-else class="yok-select__empty" role="status">{{ emptyStatusText }}</span>
          </template>
          <template v-else>
            <template v-for="group in filteredOptionGroups" :key="group.key">
              <div
                v-if="group.label"
                class="yok-select__group"
                role="group"
                :aria-label="group.label"
              >
                <span class="yok-select__group-label">{{ group.label }}</span>
                <button
                  v-for="{ option, index } in group.items"
                  :id="`${fieldId}-option-${option.value}`"
                  :key="option.value"
                  class="yok-select__option yok-focus-ring"
                  :class="{
                    'yok-select__option--active': activeOptionIndex === index,
                    'yok-select__option--selected': isOptionSelected(option)
                  }"
                  type="button"
                  role="option"
                  :aria-selected="isOptionSelected(option) ? 'true' : 'false'"
                  :aria-disabled="option.disabled ? 'true' : undefined"
                  :disabled="option.disabled"
                  tabindex="-1"
                  @click="selectOption(option)"
                  @pointermove="!option.disabled && setActiveOption(index)"
                >
                  <span>{{ option.label }}</span>
                  <span v-if="isOptionSelected(option)" class="yok-select__check" aria-hidden="true">
                    <YInternalIcon name="check" />
                  </span>
                </button>
              </div>
              <template v-else>
                <button
                  v-for="{ option, index } in group.items"
                  :id="`${fieldId}-option-${option.value}`"
                  :key="option.value"
                  class="yok-select__option yok-focus-ring"
                  :class="{
                    'yok-select__option--active': activeOptionIndex === index,
                    'yok-select__option--selected': isOptionSelected(option)
                  }"
                  type="button"
                  role="option"
                  :aria-selected="isOptionSelected(option) ? 'true' : 'false'"
                  :aria-disabled="option.disabled ? 'true' : undefined"
                  :disabled="option.disabled"
                  tabindex="-1"
                  @click="selectOption(option)"
                  @pointermove="!option.disabled && setActiveOption(index)"
                >
                  <span>{{ option.label }}</span>
                  <span v-if="isOptionSelected(option)" class="yok-select__check" aria-hidden="true">
                    <YInternalIcon name="check" />
                  </span>
                </button>
              </template>
            </template>
            <button
              v-if="createOption"
              :id="`${fieldId}-option-create`"
              class="yok-select__option yok-select__option--create yok-focus-ring"
              :class="{ 'yok-select__option--active': activeOptionIndex === createOptionIndex }"
              type="button"
              role="option"
              aria-selected="false"
              data-create-option="true"
              tabindex="-1"
              @click="selectOption(createOption)"
              @pointermove="setActiveOption(createOptionIndex)"
            >
              <span>{{ yokConfig.t('select.createOption', { label: createOption.label }) }}</span>
            </button>
            <span v-if="filteredOptions.length === 0 && !createOption" class="yok-select__empty" role="status">{{ emptyStatusText }}</span>
          </template>
        </div>
      </div>
    </Transition>
    </Teleport>
    <span v-if="error" class="yok-select__error" role="alert">{{ error }}</span>
  </div>
</template>

<style scoped>
.yok-select,
.yok-select__panel {
  --yok-select-control-min-height: var(--yok-semantic-control-min-height, 38px);
  --yok-select-control-padding-block: 0px;
  --yok-select-control-padding-inline: var(--yok-space-3);
  --yok-select-font-size: 14px;
  --yok-select-option-min-height: 36px;
  font-size: var(--yok-select-font-size);
}

.yok-select {
  display: grid;
  gap: var(--yok-space-2);
  color: var(--yok-color-text);
}

.yok-select--small {
  --yok-select-control-min-height: 32px;
  --yok-select-control-padding-inline: var(--yok-space-2);
  --yok-select-font-size: 13px;
  --yok-select-option-min-height: 32px;
}

.yok-select--large {
  --yok-select-control-min-height: 44px;
  --yok-select-control-padding-inline: var(--yok-space-4);
  --yok-select-font-size: 15px;
  --yok-select-option-min-height: 40px;
}

.yok-select--compact {
  gap: var(--yok-space-1);
}

.yok-select--compact.yok-select--medium {
  --yok-select-control-min-height: var(--yok-semantic-control-min-height, 34px);
  --yok-select-option-min-height: 32px;
}

.yok-select--compact.yok-select--large {
  --yok-select-control-min-height: 40px;
  --yok-select-option-min-height: 36px;
}

.yok-select__label {
  font-size: 13px;
  font-weight: 650;
}

.yok-select__control-wrap {
  position: relative;
  min-width: 0;
}

.yok-select__control {
  display: inline-flex;
  min-height: var(--yok-select-control-min-height);
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: var(--yok-space-2);
  border: 1px solid var(--yok-color-border);
  border-radius: var(--yok-semantic-control-radius, var(--yok-radius-md));
  background-color: var(--yok-color-surface);
  color: var(--yok-color-text);
  cursor: pointer;
  font: inherit;
  padding: var(--yok-select-control-padding-block) calc(var(--yok-select-control-padding-inline) + 22px) var(--yok-select-control-padding-block) var(--yok-select-control-padding-inline);
  text-align: left;
  background-image: var(--yok-semantic-surface-image, none);
}

.yok-select__control[aria-invalid='true'] {
  border-color: var(--yok-color-danger);
}

.yok-select__control[aria-disabled='true'] {
  cursor: not-allowed;
  opacity: 0.58;
}

.yok-select__value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.yok-select__tags {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
  padding-block: 4px;
}

.yok-select__tag {
  display: inline-flex;
  max-width: min(100%, 168px);
  align-items: center;
  gap: 4px;
  border: 1px solid color-mix(in srgb, var(--yok-color-primary) 18%, var(--yok-color-border));
  border-radius: var(--yok-radius-sm);
  background: color-mix(in srgb, var(--yok-color-primarySoft) 70%, var(--yok-color-surface));
  color: var(--yok-semantic-action-selected-text, var(--yok-color-primary));
  font-size: 12px;
  font-weight: 750;
  line-height: 1.4;
  padding: 2px 6px;
}

.yok-select__tag-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.yok-select__tag-remove {
  display: inline-grid;
  flex: 0 0 16px;
  width: 16px;
  height: 16px;
  place-items: center;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: currentColor;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  line-height: 1;
  padding: 0;
}

.yok-select__tag-remove:hover {
  background: color-mix(in srgb, var(--yok-color-primary) 14%, transparent);
}

.yok-select__tag-summary {
  flex: 0 0 auto;
  background: color-mix(in srgb, var(--yok-color-surface) 82%, var(--yok-color-primarySoft));
  color: var(--yok-color-textMuted);
}

.yok-select__value--placeholder,
.yok-select__chevron {
  color: var(--yok-color-textMuted);
}

.yok-select__chevron {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-end: var(--yok-select-control-padding-inline);
  display: inline-flex;
  flex: 0 0 16px;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  font-size: 16px;
  line-height: 1;
  pointer-events: none;
  transform: translateY(-50%);
}

.yok-select__clear {
  position: absolute;
  z-index: 1;
  inset-block-start: 50%;
  inset-inline-end: 28px;
  display: grid;
  width: 20px;
  height: 20px;
  place-items: center;
  border: 0;
  border-radius: 999px;
  background: var(--yok-color-surfaceMuted);
  color: var(--yok-color-textMuted);
  cursor: pointer;
  font: inherit;
  font-size: 14px;
  line-height: 1;
  transform: translateY(-50%);
}

.yok-select__clear:hover {
  background: var(--yok-color-primarySoft);
  color: var(--yok-semantic-action-selected-text, var(--yok-color-primary));
}

.yok-select__panel {
  z-index: var(--yok-zIndex-floating, 1000);
  display: grid;
  width: max(180px, var(--yok-floating-reference-width, 180px));
  /* 嵌入式预览可提供比浏览器视口更窄的浮层可用宽度。 */
  min-width: min(180px, var(--yok-floating-viewport-inline-size, 180px));
  max-width: min(320px, calc(100vw - 32px), var(--yok-floating-viewport-inline-size, 100vw));
  max-height: min(280px, calc(100vh - 32px));
  overflow: hidden;
  border: 1px solid var(--yok-color-border);
  border-radius: var(--yok-radius-lg);
  background-color: var(--yok-semantic-surface-raised, var(--yok-color-surface));
  background-image: var(--yok-semantic-surface-image, none);
  box-shadow: var(--yok-shadow-pop);
}

.yok-select__search {
  display: grid;
  gap: 4px;
  padding: var(--yok-space-3);
}

.yok-select__search-label {
  color: var(--yok-color-textMuted);
  font-size: 12px;
  font-weight: 700;
}

.yok-select__search-input {
  min-height: 32px;
  width: 100%;
  border: 1px solid var(--yok-color-border);
  border-radius: var(--yok-radius-md);
  background: var(--yok-color-surface);
  color: var(--yok-color-text);
  font: inherit;
  padding: 0 var(--yok-space-3);
}

.yok-select__listbox {
  display: grid;
  gap: 2px;
  max-height: 232px;
  overflow: auto;
  padding: var(--yok-space-2);
  scrollbar-gutter: stable;
}

.yok-select__listbox--with-search {
  border-top: 1px solid var(--yok-color-borderSoft, var(--yok-color-border));
}

.yok-select__listbox--virtualized {
  position: relative;
  display: block;
}

.yok-select__virtual-spacer {
  position: relative;
  min-width: 0;
}

.yok-select__virtual-track {
  position: absolute;
  inset-block-start: 0;
  inset-inline: 0;
  display: grid;
  gap: 2px;
  will-change: transform;
}

.yok-select__option {
  display: flex;
  min-height: var(--yok-select-option-min-height);
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: var(--yok-space-3);
  border: 0;
  border-radius: var(--yok-radius-md);
  background: transparent;
  color: var(--yok-color-text);
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  padding: 0 var(--yok-space-3);
  text-align: left;
}

.yok-select__option:hover:not(:disabled),
.yok-select__option--active,
.yok-select__option--selected {
  background-image: var(--yok-semantic-action-selected-image, none);
  background-color: var(--yok-semantic-action-selected-background, var(--yok-color-primarySoft));
  color: var(--yok-semantic-action-selected-text, var(--yok-color-text));
}

.yok-select__option--active {
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--yok-color-primary) 46%, transparent);
}

.yok-select__option:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.yok-select__group {
  display: grid;
  gap: 2px;
  padding-block: 4px;
}

.yok-select__group + .yok-select__group {
  border-top: 1px solid var(--yok-color-borderSoft, var(--yok-color-border));
}

.yok-select__group-label {
  color: var(--yok-color-textMuted);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0;
  padding: 4px var(--yok-space-3);
  text-transform: uppercase;
}

.yok-select__check {
  display: inline-flex;
  flex: 0 0 16px;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  color: var(--yok-semantic-action-selected-text, var(--yok-color-primary));
  font-size: 16px;
  font-weight: 850;
}

.yok-select__empty {
  display: block;
  color: var(--yok-color-textMuted);
  font-size: 13px;
  font-weight: 650;
  padding: var(--yok-space-3);
  text-align: center;
}

.yok-select__error {
  color: var(--yok-color-danger);
  font-size: 12px;
}
</style>
