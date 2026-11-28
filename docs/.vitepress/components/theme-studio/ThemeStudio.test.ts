import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ThemeStudio from './ThemeStudio.vue'
import { loadLocalDraft } from '../../theme-studio/persistence'

describe('主题工作台', () => {
  it('在预览防抖期间离开仍能恢复最后一次编辑', async () => {
    const wrapper = mount(ThemeStudio)
    await flushPromises()
    await wrapper.get('[data-studio-family="candy-lab"]').trigger('click')
    wrapper.unmount()
    try {
      expect(loadLocalDraft(localStorage).draft.family).toBe('candy-lab')
    } finally {
      localStorage.clear()
    }
  })

  it('切换预览家族时保留工作台外观，支持撤销和移动抽屉', async () => {
    const wrapper = mount(ThemeStudio, { attachTo: document.body })
    try {
      await flushPromises()
      expect(wrapper.get('[aria-label="主题配置"]').exists()).toBe(true)
      expect(wrapper.get('[aria-label="质量审计"]').exists()).toBe(true)
      await wrapper.get('[data-studio-family="aurora"]').trigger('click')
      await new Promise(resolve => setTimeout(resolve, 110))
      expect(wrapper.get('[data-studio-preview]').attributes('data-yok-theme-family')).toBe('aurora')
      expect(wrapper.element.closest('[data-yok-theme-family="aurora"]')).toBeNull()
      await wrapper.get('[data-studio-undo]').trigger('click')
      await new Promise(resolve => setTimeout(resolve, 110))
      expect(wrapper.get('[data-studio-preview]').attributes('data-yok-theme-family')).toBe('verdant')
      const toggle = wrapper.get('[aria-controls="studio-controls-drawer"]')
      await toggle.trigger('click')
      expect(toggle.attributes('aria-expanded')).toBe('true')
      expect(document.querySelector('#studio-controls-drawer')?.getAttribute('role')).toBe('dialog')
    } finally {
      wrapper.unmount()
      localStorage.clear()
    }
  })
})
