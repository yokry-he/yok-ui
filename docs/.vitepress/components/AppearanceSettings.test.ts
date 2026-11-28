import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createYokPreferences } from '@yok-ui/core'
import AppearanceSettings from './AppearanceSettings.vue'
import AppearanceSettingsPanel from './AppearanceSettingsPanel.vue'

describe('docs appearance settings', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      media: '(prefers-color-scheme: dark)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn()
    })))
  })

  afterEach(() => {
    document.body.innerHTML = ''
    document.body.style.overflow = ''
    vi.unstubAllGlobals()
  })

  it('shows Chinese-first controls for modes, twelve themes, component locales, and fonts', async () => {
    const preferences = createYokPreferences({ storage: false, syncDom: false })
    const wrapper = mount(AppearanceSettingsPanel, {
      global: { plugins: [preferences] }
    })

    expect(wrapper.text()).toContain('颜色模式')
    expect(wrapper.text()).toContain('主题风格')
    expect(wrapper.text()).toContain('组件语言')
    expect(wrapper.text()).toContain('界面字体')
    expect(wrapper.findAll('[data-theme-option]')).toHaveLength(11)
    expect(wrapper.get('details').text()).toContain('经典主题')
    expect(wrapper.findAll('[data-font-option]')).toHaveLength(5)

    await wrapper.get('[data-theme-option="yok-sakura"]').trigger('click')
    expect(preferences.theme.value).toBe('yok-sakura')
    expect(preferences.resolvedColorMode.value).toBe('light')
    expect(preferences.mode.value).toBe('system')

    preferences.setLocale('ja-JP')
    preferences.setFont('rounded')
    await nextTick()
    expect(wrapper.get('[data-appearance-preview]').attributes('lang')).toBe('ja-JP')
    expect(wrapper.get('[data-appearance-preview]').attributes('style')).toContain('ui-rounded')

    await wrapper.get('[data-reset-appearance]').trigger('click')
    expect(preferences.locale.value).toBe('zh-CN')
    expect(preferences.font.value).toBe('system')
  })

  it('switches family and mode independently and exposes density and motion choices', async () => {
    const prefs = createYokPreferences({ storage: false, syncDom: false })
    const wrapper = mount(AppearanceSettingsPanel, { global: { plugins: [prefs] } })
    expect(wrapper.findAll('[data-family-option]')).toHaveLength(16)
    await wrapper.get('[data-family-option="editorial"]').trigger('click')
    const highContrast = wrapper.get('input[value="high-contrast"]')
    await highContrast.setValue(true)
    expect(prefs.family.value).toBe('editorial')
    expect(prefs.mode.value).toBe('high-contrast')
    await wrapper.get('input[value="compact"]').setValue(true)
    await wrapper.get('input[value="none"]').setValue(true)
    expect(prefs.providerProps.value).toMatchObject({ themeDensity: 'compact', themeMotion: 'none' })
    expect(wrapper.get('[data-family-option="editorial"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('details').exists()).toBe(false)
    await wrapper.get('input[value="dark"]').setValue(true)
    expect(wrapper.findAll('[data-theme-option]')).toHaveLength(1)
    expect(wrapper.get('[data-theme-option="yok-ink"]').exists()).toBe(true)
    wrapper.unmount()
    prefs.stop()
  })

  it('exposes accessible desktop popover and mobile drawer triggers', async () => {
    const preferences = createYokPreferences({ storage: false, syncDom: false })
    const wrapper = mount(AppearanceSettings, {
      attachTo: document.body,
      global: { plugins: [preferences] }
    })

    const desktopTrigger = wrapper.get('.appearance-settings__desktop .yok-popover__trigger')
    expect(desktopTrigger.attributes('aria-expanded')).toBe('false')
    expect(desktopTrigger.attributes('aria-controls')).toBeTruthy()
    expect(desktopTrigger.find('svg').exists()).toBe(true)

    await desktopTrigger.trigger('click')
    expect(desktopTrigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('.appearance-settings__desktop [role="dialog"]').text()).toContain('外观设置')

    const mobileTrigger = wrapper.get('.appearance-settings__mobile-trigger')
    expect(mobileTrigger.attributes('aria-label')).toBe('打开外观设置')
    expect(mobileTrigger.attributes('aria-controls')).toBe('docs-appearance-settings-drawer')
    expect(mobileTrigger.attributes('aria-expanded')).toBe('false')
    expect(mobileTrigger.find('svg').exists()).toBe(true)

    await mobileTrigger.trigger('click')
    await nextTick()
    expect(mobileTrigger.attributes('aria-expanded')).toBe('true')
    expect(document.body.querySelector('#docs-appearance-settings-drawer')?.textContent).toContain('颜色模式')
    wrapper.unmount()
    preferences.stop()
  })
})
