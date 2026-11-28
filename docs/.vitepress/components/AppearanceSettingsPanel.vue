<script setup lang="ts">
import FoundationScene from './FoundationScene.vue'
import GradientStylePicker from './GradientStylePicker.vue'
import { computed, nextTick, ref, useId, watch } from 'vue'
import { createGradientTheme, resolveLegacyThemeName, builtinThemes, darkSkinOptions, themeFamilies, type YokThemeDensitySelection, type YokThemeMode, type YokThemeMotion, type YokThemeName } from '@yok-ui/themes'
import {
  builtinYokFonts,
  resolveYokFontFamily,
  useYokPreferences,
  YButton, YInput, YColorPicker, YConfigProvider,
  YRadioGroup, YTabs,
  YSelect
} from '@yok-ui/core'

const emit = defineEmits<{ editing: [open: boolean] }>()
const preferences = useYokPreferences()
const { family, mode, density, motion, themeFont, font, locale, legacyTheme } = preferences
type SavedTheme = typeof preferences.savedGradients.value[number]
const originalName = ref('')
const draft = ref<SavedTheme>()
const confirmingDelete = ref(false)
const editError = ref('')
const editNotice = ref('')
const nameInputId = useId()
const editorId = useId()
const previewTheme = computed(() => draft.value && createGradientTheme(draft.value.seed, draft.value.style, draft.value.mode))
const panel = ref<HTMLElement>()
const tabsId = useId()
const section = ref(preferences.activeGradient.value ? 'mine' : 'builtin')
const tabs = [{ label: '内置主题', value: 'builtin' }, { label: '我的主题', value: 'mine' }]
const classics = computed(() => builtinThemes.filter(item => resolveLegacyThemeName(item.name).mode === preferences.resolvedMode.value))
const activeClassic = computed(() => classics.value.some(item => item.name === legacyTheme.value))
const savedFilter = ref('all')
const showFilter = computed(() => preferences.savedGradients.value.length >= 6)
const filterOptions = [{ label: '全部', value: 'all' }, { label: '浅色', value: 'light' }, { label: '深色', value: 'dark' }]
watch(showFilter, visible => { if (!visible) savedFilter.value = 'all' })
watch(() => section.value === 'mine' && !!draft.value, editing => emit('editing', editing))
const savedThemes = computed(() => preferences.savedGradients.value.filter(item => savedFilter.value === 'all' || item.mode === savedFilter.value).map(item => ({
  item, theme: createGradientTheme(item.seed, item.style, item.mode)
})))

async function editTheme(item?: SavedTheme) {
  originalName.value = item?.name ?? ''
  draft.value = item ? { ...item } : {
    name: '', seed: familySwatches.value[family.value], style: 'prism',
    mode: preferences.resolvedColorMode.value
  }
  confirmingDelete.value = false
  editError.value = ''
  editNotice.value = ''
  await nextTick()
  document.getElementById(nameInputId)?.focus()
}

async function closeEditor(focusName = originalName.value) {
  draft.value = undefined
  confirmingDelete.value = false
  editError.value = ''
  await nextTick()
  const buttons = Array.from(panel.value?.querySelectorAll<HTMLElement>('[data-edit-theme]') ?? [])
  const target = buttons.find(button => button.dataset.editTheme === focusName) 
    ?? panel.value?.querySelector<HTMLElement>('[data-create-theme]')
  target?.focus()
}

function saveChanges(apply = false) {
  if (!draft.value || confirmingDelete.value) return
  const error = originalName.value ? preferences.updateGradient(originalName.value, draft.value, apply) : preferences.saveGradient(draft.value, apply)
  editError.value = error ?? ''
  if (editError.value) return
  if (savedFilter.value !== draft.value.mode) savedFilter.value = 'all'
  const name = draft.value.name.trim()
  editNotice.value = (apply ? '已保存并应用「' : '已保存「') + name + '」。'
  void closeEditor(name)
}

async function showDeleteConfirmation(open: boolean) {
  confirmingDelete.value = open
  await nextTick()
  panel.value?.querySelector<HTMLElement>(open ? '[data-keep-theme]' : '[data-delete-theme]')?.focus()
}

function removeTheme() {
  editError.value = preferences.deleteGradient(originalName.value) ?? ''
  if (editError.value) return
  editNotice.value = '已删除「' + originalName.value + '」。'
  void closeEditor()
}
const familySwatches = computed(() => Object.fromEntries(themeFamilies.map(item => [
  item.id, (item.modes[preferences.resolvedMode.value].primitive.color.brand as Record<string, string>)[500]
])))
const colorModeOptions = [
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
  { label: '高对比', value: 'high-contrast' },
  { label: '跟随系统', value: 'system' }
]
const densityOptions = [
  { label: '随家族', value: 'family' }, { label: '紧凑', value: 'compact' },
  { label: '标准', value: 'standard' }, { label: '舒适', value: 'comfortable' }
]
const motionOptions = [
  { label: '无动效', value: 'none' }, { label: '轻微', value: 'subtle' }, { label: '丰富', value: 'expressive' }
]
const localeOptions = [
  { label: '简体中文', value: 'zh-CN' },
  { label: 'English（组件文案）', value: 'en-US' },
  { label: '日本語（组件文案）', value: 'ja-JP' }
]
const fontOptions = Object.values(builtinYokFonts)
const previewStyle = computed(() => ({ fontFamily: legacyTheme.value || themeFont.value !== 'family' || font.value !== 'system'
  ? resolveYokFontFamily(font.value) : 'var(--yok-font-family)' }))

function setColorMode(value: string | number) {
  preferences.setMode(value as YokThemeMode | 'system')
}

function setLocale(value: string | string[]) {
  if (typeof value === 'string') {
    preferences.setLocale(value)
  }
}

function setTheme(theme: YokThemeName) {
  const followSystem = mode.value === 'system'
  preferences.setTheme(theme)
  if (followSystem) preferences.setMode('system')
}
</script>

<template>
  <div ref="panel" class="appearance-panel">
    <YTabs :id="tabsId" v-model="section" :tabs="tabs" aria-label="主题来源">
      <div v-show="section === 'builtin'" class="appearance-panel__tab-content">
        <section class="appearance-panel__section">
          <YRadioGroup
            label="颜色模式"
            :model-value="mode"
            :options="colorModeOptions"
            @update:model-value="setColorMode"
          />
        </section>

        <section class="appearance-panel__section" aria-label="主题风格">
          <h3 class="appearance-panel__title">主题风格</h3>
          <div class="appearance-panel__theme-grid">
            <YButton
              v-for="item in themeFamilies"
              :key="item.id"
              class="appearance-panel__family"
              :data-family-option="item.id"
              :aria-pressed="!preferences.activeGradient.value && !activeClassic && family === item.id"
              variant="secondary"
              @click="preferences.setFamily(item.id)"
            >
              <span class="appearance-panel__choice">
                <span class="appearance-panel__swatch" aria-hidden="true"
                  :style="{ '--swatch-primary': familySwatches[item.id], '--swatch-surface': 'var(--yok-color-surface)' }" />
                <span class="appearance-panel__name">{{ preferences.resolvedMode.value === 'dark' ? darkSkinOptions.find(skin => skin.family === item.id)?.label ?? item.label : item.label }}</span>
              </span>
            </YButton>
          </div>
          <details v-if="classics.length" :open="activeClassic" class="appearance-panel__compat">
            <summary class="appearance-panel__summary">经典主题（{{ classics.length }} 套）</summary>
          <p class="appearance-panel__hint">来自旧版组件库的配色预设。</p>
          <div class="appearance-panel__theme-grid">
            <button
              v-for="themeItem in classics"
              :key="themeItem.name"
              class="appearance-panel__theme"
              :class="{ 'appearance-panel__theme--active': legacyTheme === themeItem.name }"
              type="button"
              :data-theme-option="themeItem.name"
              :aria-pressed="legacyTheme === themeItem.name ? 'true' : 'false'"
              @click="setTheme(themeItem.name)"
            >
              <span
                class="appearance-panel__swatch"
                :style="{ '--swatch-primary': themeItem.primary, '--swatch-surface': themeItem.surface }"
                aria-hidden="true"
              />
              <span class="appearance-panel__option-copy">
                <strong>{{ themeItem.label }}</strong>
                <small>{{ themeItem.labelEn }}</small>
              </span>
            </button>
          </div>
          </details>
        </section>
      </div>
      <div v-show="section === 'mine'" class="appearance-panel__tab-content">
        <section class="appearance-panel__section" aria-label="我的主题">
          <div class="appearance-panel__heading">
            <h3 class="appearance-panel__title">已保存的主题</h3>
            <YButton v-if="!draft" size="sm" variant="secondary" data-create-theme @click="editTheme()">创建主题</YButton>
          </div>
          <YRadioGroup v-if="showFilter" v-model="savedFilter" label="筛选收藏" :options="filterOptions" />
          <p v-if="showFilter && !savedThemes.length" class="appearance-panel__hint">此分类下暂无主题。</p>
          <p v-if="!preferences.savedGradients.value.length && !draft" class="appearance-panel__hint">尚未保存自定义主题。</p>
          <div v-for="{ item, theme } in savedThemes" :key="item.name" class="appearance-panel__saved-row">
            <YConfigProvider :theme-family="theme.family" :theme-mode="item.mode" :theme-overrides="theme.overrides">
              <YButton block
              class="appearance-panel__saved" variant="secondary"
              :aria-pressed="preferences.activeGradient.value === item.name" @click="preferences.selectGradient(item.name)">
                <span class="appearance-panel__choice">
                  <span class="appearance-panel__swatch appearance-panel__saved-swatch" aria-hidden="true" />
                  <span class="appearance-panel__option-copy">
                    <span class="appearance-panel__name">{{ item.name }}</span>
                    <small>{{ item.mode === 'dark' ? '深色' : '浅色' }}{{ preferences.activeGradient.value === item.name ? ' · 使用中' : '' }}</small>
                  </span>
                </span>
              </YButton>
            </YConfigProvider>
            <YButton size="sm" variant="ghost" :aria-label="'编辑「' + item.name + '」'" :data-edit-theme="item.name"
              @click="editTheme(item)">编辑</YButton>
          </div>
          <div v-if="draft" class="appearance-panel__editor appearance-panel__workspace">
            <form :id="editorId" class="appearance-panel__editor" :aria-label="originalName ? '编辑我的主题' : '创建我的主题'" @submit.prevent="saveChanges(true)">
              <YInput :id="nameInputId" v-model="draft.name" label="主题名称" :maxlength="64" />
              <YColorPicker v-model="draft.seed" label="主题色" :clearable="false" :show-value="false" />
              <GradientStylePicker v-model="draft.style" :mode="draft.mode" :seed="draft.seed" />
            </form>
            <section v-if="previewTheme" aria-label="主题实时预览" class="appearance-panel__editor">
              <h3 class="appearance-panel__title">实时预览</h3>
              <YConfigProvider class="appearance-scene" locale="zh-CN" :theme-family="previewTheme.family"
                :theme-mode="draft.mode" :theme-overrides="previewTheme.overrides">
                <FoundationScene />
              </YConfigProvider>
            </section>
            <p v-if="editError" role="alert">{{ editError }}</p>
            <div v-if="!confirmingDelete" class="appearance-panel__edit-actions">
              <YButton variant="primary" native-type="submit" :form="editorId">保存并应用</YButton>
              <YButton v-if="!originalName || originalName !== preferences.activeGradient.value" variant="secondary" @click="saveChanges()">{{ originalName ? '保存修改' : '保存主题' }}</YButton>
              <YButton variant="secondary" @click="closeEditor()">取消</YButton>
              <YButton v-if="originalName" variant="ghost" data-delete-theme @click="showDeleteConfirmation(true)">删除主题</YButton>
            </div>
            <div v-else class="appearance-panel__editor">
              <p>删除「{{ originalName }}」？{{ preferences.activeGradient.value === originalName ? '全站将切换为同风格的内置配色。' : '' }}</p>
              <div class="appearance-panel__edit-actions">
                <YButton variant="secondary" data-keep-theme @click="showDeleteConfirmation(false)">保留主题</YButton>
                <YButton type="danger" @click="removeTheme">确认删除</YButton>
              </div>
            </div>
          </div>
        </section>

        <p v-if="editNotice" role="status">{{ editNotice }}</p>
      </div>
    </YTabs>

    <section class="appearance-panel__section">
      <YRadioGroup label="控件密度" :model-value="density" :options="densityOptions"
        @update:model-value="preferences.setDensity($event as YokThemeDensitySelection)" />
      <YRadioGroup label="交互动效" :model-value="motion" :options="motionOptions"
        @update:model-value="preferences.setMotion($event as YokThemeMotion)" />
    </section>

    <section class="appearance-panel__section">
      <YSelect
        label="组件语言"
        :model-value="locale"
        :options="localeOptions"
        @update:model-value="setLocale"
      />
      <p class="appearance-panel__hint">当前文档以中文为主，此设置用于组件内置文案和示例。</p>
    </section>

    <section class="appearance-panel__section" aria-label="界面字体">
      <div class="appearance-panel__heading">
        <h3 class="appearance-panel__title">界面字体</h3>
      </div>
      <div class="appearance-panel__font-list">
        <YButton variant="secondary" :aria-pressed="!legacyTheme && themeFont === 'family'"
          @click="preferences.setThemeFont('family')">沿用家族字体</YButton>
        <button
          v-for="fontItem in fontOptions"
          :key="fontItem.name"
          class="appearance-panel__font"
          :class="{ 'appearance-panel__font--active': (legacyTheme ? font : themeFont) === fontItem.name }"
          type="button"
          :data-font-option="fontItem.name"
          :aria-pressed="(legacyTheme ? font : themeFont) === fontItem.name ? 'true' : 'false'"
          :style="{ fontFamily: fontItem.family }"
          @click="legacyTheme ? preferences.setFont(fontItem.name) : preferences.setThemeFont(fontItem.name)"
        >
          <span class="appearance-panel__option-copy">
            <strong>{{ fontItem.label }}</strong>
            <small>{{ fontItem.labelEn }}</small>
          </span>
          <span aria-hidden="true">Aa 字</span>
        </button>
      </div>
    </section>

    <section
      class="appearance-panel__preview"
      data-appearance-preview
      :lang="locale"
      :style="previewStyle"
    >
      <span>实时预览</span>
      <strong>清爽、可靠，也有一点可爱。</strong>
      <small>Yok UI · Vue 3 组件库</small>
    </section>

    <YButton
      data-reset-appearance
      variant="secondary"
      block
      @click="preferences.reset"
    >
      恢复默认设置
    </YButton>
  </div>
</template>

<style scoped>
.appearance-panel__tab-content { display:grid; gap:1rem; min-width:0; }
@media (min-width: 768px) {
  .appearance-panel__workspace { grid-template-columns:minmax(0, .85fr) minmax(0, 1.15fr); align-items:start; }
  .appearance-panel__workspace > .appearance-panel__edit-actions,
  .appearance-panel__workspace > [role="alert"] { grid-column:1 / -1; }
}
.appearance-scene { --yok-table-min-width:0; display:grid; gap:.75rem; padding:.65rem; border-radius:var(--yok-radius-lg); background:var(--yok-semantic-page-image) var(--yok-semantic-page-background); }
.appearance-panel__saved-row { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:.5rem; }
.appearance-panel__editor { display:grid; gap:.75rem; min-width:0; }
.appearance-panel__edit-actions { display:flex; gap:.5rem; flex-wrap:wrap; }

.appearance-panel__name { white-space:normal; overflow-wrap:anywhere; }
.appearance-panel__saved[aria-pressed=true] { outline:2px solid var(--yok-semantic-focus-ring-color); outline-offset:-2px; }
.appearance-panel {
  display: grid;
  max-height: min(680px, 72vh);
  gap: 16px;
  min-width: 0;
  overflow-y: auto;
  padding: 2px 4px 2px 0;
}

.appearance-panel__section {
  display: grid;
  gap: 10px;
  min-width: 0;
}

.appearance-panel__section + .appearance-panel__section {
  border-top: 1px solid var(--yok-color-border);
  padding-top: 16px;
}

.appearance-panel__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.appearance-panel__title {
  margin: 0;
  font-size: 14px;
}

.appearance-panel__summary {
  padding-block: 6px;
  color: var(--yok-color-textMuted);
  cursor: pointer;
}

.appearance-panel__family,
.appearance-panel__saved {
  justify-content: flex-start;
  min-width: 0;
  padding-inline: 10px;
  text-align: start;
  white-space: normal;
}

.appearance-panel__choice {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.appearance-panel__family[aria-pressed="true"] {
  border-color: var(--yok-color-primary);
  box-shadow: inset 0 0 0 1px var(--yok-color-primary);
}

.appearance-panel__hint {
  margin: 0;
  color: var(--yok-color-textMuted);
  font-size: 12px;
}

.appearance-panel__theme-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.appearance-panel__theme,
.appearance-panel__font {
  min-width: 0;
  border: 1px solid var(--yok-color-border);
  border-radius: var(--yok-radius-md);
  background: var(--yok-color-surface);
  color: var(--yok-color-text);
  cursor: pointer;
  font: inherit;
  text-align: left;
}

.appearance-panel__theme {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 7px 10px;
}

.appearance-panel__theme:hover,
.appearance-panel__font:hover {
  border-color: var(--yok-color-primary);
  background: var(--yok-color-primarySoft);
}

.appearance-panel__theme:focus-visible,
.appearance-panel__font:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--yok-color-primary) 28%, transparent);
  outline-offset: 2px;
}

.appearance-panel__theme--active,
.appearance-panel__font--active {
  border-color: var(--yok-color-primary);
  box-shadow: inset 0 0 0 1px var(--yok-color-primary);
}

.appearance-panel__swatch {
  position: relative;
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  border: 1px solid color-mix(in srgb, var(--swatch-primary) 32%, transparent);
  border-radius: 8px;
  background: var(--swatch-surface);
}

.appearance-panel__swatch::after {
  position: absolute;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: var(--swatch-primary);
  content: '';
  inset: 8px;
}

.appearance-panel__option-copy {
  display: grid;
  min-width: 0;
  gap: 1px;
}

.appearance-panel__option-copy strong,
.appearance-panel__option-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.appearance-panel__option-copy strong {
  font-size: 13px;
}

.appearance-panel__option-copy small {
  color: var(--yok-color-textMuted);
  font-size: 11px;
}

.appearance-panel__font-list {
  display: grid;
  gap: 8px;
}

.appearance-panel__font {
  display: flex;
  min-height: 48px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
}

.appearance-panel__preview {
  display: grid;
  gap: 4px;
  border: 1px solid var(--yok-color-border);
  border-radius: var(--yok-radius-md);
  background: var(--yok-color-surfaceMuted);
  padding: 13px;
}

.appearance-panel__saved,
.appearance-panel__preview {
  background-image: var(--yok-semantic-surface-image, none);
}
.appearance-panel__saved-swatch {
  --swatch-primary: var(--yok-semantic-action-primary-default);
  --swatch-surface: var(--yok-color-surface);
}
.appearance-panel__saved-swatch::after {
  background-image: var(--yok-components-button-primary-image, none);
}

.appearance-panel__preview span,
.appearance-panel__preview small {
  color: var(--yok-color-textMuted);
  font-size: 11px;
}

.appearance-panel__preview strong {
  font-size: 15px;
}

@media (max-width: 767px) {
  .appearance-panel {
    max-height: none;
    overflow: visible;
    padding-right: 0;
  }
}
</style>
