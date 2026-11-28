import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import YTreeSelect from './YTreeSelect.vue'
import type { YTreeSelectNode } from './YTreeSelect.vue'

const nodes: YTreeSelectNode[] = [
  {
    key: 'core',
    label: 'Core',
    children: [
      { key: 'button', label: 'Button' },
      { key: 'select', label: 'Select' }
    ]
  },
  {
    key: 'admin',
    label: 'Admin',
    children: [
      { key: 'users', label: 'Users' },
      { key: 'audit', label: 'Audit log', disabled: true }
    ]
  }
]

describe('YTreeSelect', () => {
  it('uses the active locale for default trigger, search and empty labels', async () => {
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: '',
        nodes: [],
        filterable: true
      },
      attachTo: document.body
    })

    const trigger = wrapper.get('[role="combobox"]')

    expect(trigger.text()).toContain('请选择节点')
    expect(trigger.attributes('aria-label')).toBe('请选择节点')

    await trigger.trigger('click')

    expect(wrapper.get('[role="searchbox"]').attributes('placeholder')).toBe('搜索节点')
    expect(wrapper.get('[role="status"]').text()).toBe('无匹配节点')
  })

  it('selects a leaf node from the floating tree panel', async () => {
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: '',
        label: 'Component',
        nodes,
        defaultExpandedKeys: ['core']
      },
      attachTo: document.body
    })

    await wrapper.get('[role="combobox"]').trigger('click')

    expect(wrapper.get('[role="tree"]').attributes('aria-label')).toBe('Component 的可选节点')
    expect(wrapper.get('[role="combobox"]').attributes('aria-expanded')).toBe('true')

    await wrapper.get('[data-tree-select-key="button"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['button'])
    expect(wrapper.emitted('change')?.[0]).toEqual(['button'])
    expect(wrapper.emitted('visibleChange')?.at(0)).toEqual([true])
    expect(wrapper.find('[role="tree"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('can select any level when checkStrictly is enabled', async () => {
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: '',
        nodes,
        checkStrictly: true
      }
    })

    await wrapper.get('[role="combobox"]').trigger('click')
    await wrapper.get('[data-tree-select-key="core"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['core'])
  })

  it('keeps parent nodes as expand toggles when checkStrictly is disabled', async () => {
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: '',
        nodes,
        defaultExpandedKeys: []
      }
    })

    await wrapper.get('[role="combobox"]').trigger('click')
    await wrapper.get('[data-tree-select-key="core"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.find('[data-tree-select-key="button"]').exists()).toBe(true)
  })

  it('supports multiple selected tags, remove and clear', async () => {
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: ['button'],
        nodes,
        multiple: true,
        clearable: true,
        defaultExpandedKeys: ['core']
      }
    })

    expect(wrapper.findAll('.yok-tree-select__tag-label').map((tag) => tag.text())).toEqual(['Button'])

    await wrapper.get('[role="combobox"]').trigger('click')
    await wrapper.get('[data-tree-select-key="select"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['button', 'select']])
    expect(wrapper.find('[role="tree"]').exists()).toBe(true)

    await wrapper.setProps({ modelValue: ['button', 'select'] })
    await wrapper.get('[aria-label="移除 Button"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([['select']])
    expect(wrapper.emitted('remove')?.[0]).toEqual(['button'])

    await wrapper.get('[aria-label="清空选择"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[2]).toEqual([[]])
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('filters tree nodes and emits search', async () => {
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: '',
        nodes,
        filterable: true
      },
      attachTo: document.body
    })

    await wrapper.get('[role="combobox"]').trigger('click')
    await wrapper.get('[role="searchbox"]').setValue('audit')
    await nextTick()

    expect(wrapper.emitted('search')?.at(-1)).toEqual(['audit'])
    expect(wrapper.find('[data-tree-select-key="core"]').exists()).toBe(false)
    expect(wrapper.get('[data-tree-select-key="audit"]').text()).toContain('Audit log')

    await wrapper.get('[data-tree-select-key="audit"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    wrapper.unmount()
  })

  it('keeps DOM focus on the combobox and navigates enabled treeitems with aria-activedescendant', async () => {
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: '',
        nodes,
        defaultExpandedKeys: ['core']
      },
      attachTo: document.body
    })

    const combobox = wrapper.get('[role="combobox"]')
    combobox.element.focus()
    await combobox.trigger('keydown', { key: 'ArrowDown' })
    await nextTick()

    const items = wrapper.findAll('[role="treeitem"]')
    expect(document.activeElement).toBe(combobox.element)
    expect(combobox.attributes('aria-activedescendant')).toBe(items[0].attributes('id'))
    expect(items.every((item) => item.attributes('tabindex') === '-1')).toBe(true)

    await combobox.trigger('keydown', { key: 'ArrowDown' })
    expect(combobox.attributes('aria-activedescendant')).toBe(items[1].attributes('id'))

    await combobox.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['button'])
    expect(document.activeElement).toBe(combobox.element)

    wrapper.unmount()
  })

  it('supports Home, End, branch navigation, Space and Escape with a stable focus host', async () => {
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: ['button'],
        nodes,
        multiple: true,
        defaultExpandedKeys: ['core', 'admin']
      },
      attachTo: document.body
    })

    const combobox = wrapper.get('[role="combobox"]')
    combobox.element.focus()
    await combobox.trigger('keydown', { key: 'Enter' })
    await nextTick()

    await combobox.trigger('keydown', { key: 'End' })
    expect(combobox.attributes('aria-activedescendant')).toContain('-node-users')

    await combobox.trigger('keydown', { key: 'ArrowUp' })
    expect(combobox.attributes('aria-activedescendant')).toContain('-node-admin')

    await combobox.trigger('keydown', { key: 'Home' })
    expect(combobox.attributes('aria-activedescendant')).toContain('-node-core')

    await combobox.trigger('keydown', { key: 'ArrowRight' })
    expect(combobox.attributes('aria-activedescendant')).toContain('-node-button')

    await combobox.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([[]])
    expect(wrapper.find('[role="tree"]').exists()).toBe(true)
    expect(document.activeElement).toBe(combobox.element)

    await combobox.trigger('keydown', { key: 'ArrowLeft' })
    expect(combobox.attributes('aria-activedescendant')).toContain('-node-core')

    await combobox.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="tree"]').exists()).toBe(false)
    expect(document.activeElement).toBe(combobox.element)

    wrapper.unmount()
  })

  it('does not leave the active branch when all direct children are disabled', async () => {
    const branchNodes: YTreeSelectNode[] = [
      {
        key: 'disabled-branch',
        label: 'Disabled branch',
        children: [
          { key: 'disabled-child', label: 'Disabled child', disabled: true }
        ]
      },
      {
        key: 'enabled-branch',
        label: 'Enabled branch',
        children: [
          { key: 'enabled-child', label: 'Enabled child' }
        ]
      }
    ]
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: '',
        nodes: branchNodes,
        defaultExpandedKeys: ['disabled-branch', 'enabled-branch']
      },
      attachTo: document.body
    })

    const combobox = wrapper.get('[role="combobox"]')
    combobox.element.focus()
    await combobox.trigger('keydown', { key: 'ArrowDown' })
    await nextTick()

    expect(combobox.attributes('aria-activedescendant')).toContain('-node-disabled-branch')

    await combobox.trigger('keydown', { key: 'ArrowRight' })

    expect(combobox.attributes('aria-activedescendant')).toContain('-node-disabled-branch')

    wrapper.unmount()
  })

  it('keeps filter focus on the searchbox and skips disabled treeitems', async () => {
    const wrapper = mount(YTreeSelect, {
      props: {
        modelValue: '',
        nodes,
        filterable: true,
        defaultExpandedKeys: ['admin']
      },
      attachTo: document.body
    })

    const combobox = wrapper.get('[role="combobox"]')
    combobox.element.focus()
    await combobox.trigger('keydown', { key: 'Enter' })
    await nextTick()

    const searchbox = wrapper.get('[role="searchbox"]')
    expect(document.activeElement).toBe(searchbox.element)
    expect(searchbox.attributes('aria-expanded')).toBe('true')

    await searchbox.setValue('a')
    await nextTick()
    await searchbox.trigger('keydown', { key: 'ArrowDown' })

    expect(document.activeElement).toBe(searchbox.element)
    expect(searchbox.attributes('aria-activedescendant')).not.toContain('-node-audit')

    await searchbox.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="tree"]').exists()).toBe(false)
    expect(document.activeElement).toBe(combobox.element)

    wrapper.unmount()
  })
})
