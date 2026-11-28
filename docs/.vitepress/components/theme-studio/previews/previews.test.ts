import { flushPromises, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { YConfigProvider } from '@yok-ui/core'
import HomePreview from './HomePreview.vue'
import DocsPreview from './DocsPreview.vue'
import ComponentMatrixPreview from './ComponentMatrixPreview.vue'
import StateMatrixPreview from './StateMatrixPreview.vue'

afterEach(() => document.body.replaceChildren())

describe('工作台真实预览', () => {
  it('切换内容压力仍能使用首页操作与文档示例', async () => {
    const home = mount(HomePreview, { props: { content: 'ja-JP' } })
    expect(home.get('[data-testid="preview-home"]').attributes('lang')).toBe('ja-JP')
    await home.get('[data-testid="home-install"]').trigger('click')
    expect(home.get('[data-testid="home-install-command"]').text()).toContain('pnpm add')
    await home.setProps({ content: 'large-text' })
    expect(home.get('[data-testid="preview-home"]').attributes('data-text-scale')).toBe('200')
    const docs = mount(DocsPreview, { props: { content: 'en-US' } })
    expect(docs.get('[data-testid="preview-docs"]').attributes('lang')).toBe('en-US')
    expect(docs.find('table').exists()).toBe(true)
    await docs.get('input').setValue('Maple')
    expect(docs.get('output').text()).toContain('Maple')
  })

  it('按分类装载实际组件并定位审计要求的控件与状态', async () => {
    const wrapper = mount(ComponentMatrixPreview, { attachTo: document.body })
    await flushPromises()
    expect(wrapper.find('[data-testid="sample-button-default"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="sample-select-default"]').exists()).toBe(false)
    await wrapper.setProps({ auditTarget: { component: 'select', state: 'focus', requestId: 1 } })
    await flushPromises()
    const sample = wrapper.get('[data-testid="sample-select-focus"]')
    expect(sample.get('[role="combobox"]').element).toBe(document.activeElement)
    wrapper.unmount()
  })

  it('禁用、错误、加载、按下、悬停均提供真实控件或对应交互样式', async () => {
    const wrapper = mount(StateMatrixPreview, { props: { auditTarget: { component:'button', state:'disabled' } } })
    expect(wrapper.get('[data-testid="sample-button-disabled"] button').attributes('disabled')).toBeDefined()
    await wrapper.setProps({ auditTarget: { component: 'input', state: 'error' } })
    expect(wrapper.find('input[aria-invalid="true"]').exists()).toBe(true)
    await wrapper.setProps({ auditTarget: { component:'button', state:'loading' } })
    expect(wrapper.find('[data-testid="sample-button-loading"] .yok-button__spinner').exists()).toBe(true)
    for (const state of ['pressed', 'hover']) {
      await wrapper.setProps({ auditTarget: { component:'button', state } })
      expect(wrapper.get(`[data-testid="sample-button-${state}"] button`).classes()).toContain(`preview-action--${state}`)
    }
  })

  it('审计的正文与表面层级问题可定位到真实节点', async () => {
    const docs = mount(DocsPreview, { attachTo: document.body, props: { auditTarget: { component: 'text', state: 'default' } } })
    await nextTick()
    expect(docs.get('[data-testid="sample-text-default"]').element).toBe(document.activeElement)
    docs.unmount()
    const matrix = mount(ComponentMatrixPreview, { attachTo: document.body, props: { auditTarget: { component: 'card' } } })
    await flushPromises()
    expect(matrix.get('[data-testid="sample-card-default"]').find('.yok-card').exists()).toBe(true)
    matrix.unmount()
  })

  it('放大内容中的 Select 和 Tooltip 使用内容域 Portal，工具栏选择器保留原比例', async () => {
    const wrapper = mount(YConfigProvider, {
      attachTo: document.body,
      props: { themeFamily: 'aurora' },
      slots: { default: () => h(StateMatrixPreview, { content: 'large-text', auditTarget: { component: 'select', state: 'default' } }) }
    })
    const page = wrapper.get('.studio-preview-frame__page')
    const sample = page.get('[data-testid="sample-select-default"]')
    await sample.get('[role="combobox"]').trigger('click')
    expect(page.find('[data-yok-portal] [role="listbox"]').exists()).toBe(true)
    await sample.get('[role="combobox"]').trigger('keydown', { key: 'Escape' })
    await wrapper.get('.preview-frame-toolbar [role="combobox"]').trigger('click')
    expect(page.find('[data-yok-portal] [role="listbox"]').exists()).toBe(false)
    expect(wrapper.find('[data-yok-portal] [role="listbox"]').exists()).toBe(true)
    wrapper.unmount()
    const tip = mount(StateMatrixPreview, { attachTo: document.body, props: { content: 'large-text', auditTarget: { component: 'tooltip', state: 'hover' } } })
    await nextTick()
    expect(tip.get('.studio-preview-frame__page').find('[data-yok-portal] [role="tooltip"]').exists()).toBe(true)
    tip.unmount()
  })

  it('弹窗存在于预览主题 Portal，外层工作台保持原主题', async () => {
    const wrapper = mount(YConfigProvider, {
      attachTo: document.body, props: { themeFamily:'verdant' },
      slots: { default: () => h(YConfigProvider, { themeFamily:'aurora', themeMode:'dark' }, {
        default: () => h(StateMatrixPreview, { auditTarget:{ component:'modal', state:'default' } })
      }) }
    })
    await wrapper.get('[data-testid="sample-modal-default"] button').trigger('click')
    await nextTick()
    const dialog = document.body.querySelector('[role="dialog"]')
    expect(dialog?.closest('[data-yok-portal]')?.parentElement?.dataset.yokThemeFamily).toBe('aurora')
    expect(wrapper.attributes('data-yok-theme-family')).toBe('verdant')
    wrapper.unmount()
  })
})
