import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import YConfigProvider from '../components/config-provider/YConfigProvider.vue'
import YModal from '../components/modal/YModal.vue'
import YSelect from '../components/select/YSelect.vue'
import YTooltip from '../components/tooltip/YTooltip.vue'

describe('主题浮层目标', () => {
  it('在两个作用域分别打开选择器、提示和弹窗，显式目标变更后移至目标', async () => {
    const external = document.createElement('div')
    external.id = 'explicit-target'
    document.body.append(external)
    const explicit = ref<string | undefined>()
    const Host = defineComponent({
      setup() {
        return () => h('div', ['verdant', 'aurora'].map((family) =>
          h(YConfigProvider, { themeFamily: family as 'verdant' | 'aurora' }, () => [
            h(YSelect, { options: [{ value: family, label: family }], teleportTo: explicit.value }),
            h(YTooltip, { open: true, content: family, teleportTo: explicit.value }, () => h('button', family)),
            h(YModal, { open: true, title: family, teleportTo: explicit.value })
          ])
        ))
      }
    })
    const wrapper = mount(Host, { attachTo: document.body })
    try {
      await nextTick()
      for (const trigger of wrapper.findAll('[role=combobox]')) await trigger.trigger('click')
      for (const scope of wrapper.findAll('.yok-config-provider')) {
        const portal = scope.get('[data-yok-portal]')
        const family = scope.attributes('data-yok-theme-family')
        expect(portal.get('[role=listbox]').text()).toContain(family)
        expect(portal.get('[role=tooltip]').text()).toBe(family)
        expect(portal.get('[role=dialog]').attributes('aria-label')).toBe(family)
      }
      explicit.value = '#explicit-target'
      await nextTick()
      for (const role of ['listbox', 'tooltip', 'dialog']) {
        expect(external.querySelectorAll(`[role=${role}]`)).toHaveLength(2)
        expect(wrapper.find(`[data-yok-portal] [role=${role}]`).exists()).toBe(false)
      }
    } finally {
      wrapper.unmount()
      external.remove()
    }
  })
  it('对话框内可搜索的选择器仍在焦点约束范围内，键盘可正常选中', async () => {
    const wrapper = mount(YConfigProvider, {
      props: { themeFamily: 'aurora' },
      attachTo: document.body,
      slots: { default: () => h(YModal, { open: true, title: '设置' }, () =>
        h(YSelect, { filterable: true, options: [{ value: 'local', label: '局部选项' }] })) }
    })
    try {
      await nextTick()
      await wrapper.get('[role=combobox]').trigger('click')
      await nextTick()
      const search = wrapper.get('[role=searchbox]')
      expect(document.activeElement).toBe(search.element)
      await search.trigger('keydown', { key: 'Enter' })
      expect(wrapper.find('[role=searchbox]').exists()).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })
})
