import { readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ApiTable from './ApiTable.vue'

const rows = [
  {
    name: 'modelValue',
    type: 'string',
    defaultValue: "''",
    description: '输入值，支持 v-model。',
    required: true
  },
  {
    name: 'disabled',
    type: 'boolean',
    defaultValue: 'false',
    description: '禁用状态。'
  }
]

const searchableRows = [
  ...rows,
  {
    name: 'placeholder',
    type: 'string',
    defaultValue: "''",
    description: '占位文本。'
  },
  {
    name: 'clearable',
    type: 'boolean',
    defaultValue: 'false',
    description: '允许清空输入值。'
  },
  {
    name: 'invalid',
    type: 'boolean',
    defaultValue: 'false',
    description: '外部校验传入的无效状态。'
  }
]

describe('ApiTable', () => {
  it('renders structured rows with section metadata', () => {
    const wrapper = mount(ApiTable, {
      props: {
        rows,
        kind: 'props',
        anchorId: 'api-y-input-props',
        aliases: ['api-props']
      }
    })

    expect(wrapper.find('.api-table').attributes('id')).toBe('api-y-input-props')
    expect(wrapper.find('#api-props').exists()).toBe(true)
    expect(wrapper.find('#api-y-input-props-model-value').exists()).toBe(true)
    expect(wrapper.find('#api-props-model-value').exists()).toBe(true)
    expect(wrapper.find('.api-table__row-anchor').attributes('href')).toBe('#api-y-input-props-model-value')
    expect(wrapper.find('h3').text()).toBe('属性 Props')
    expect(wrapper.text()).toContain('modelValue')
    expect(wrapper.text()).toContain('必填')
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    expect(wrapper.find('.api-table__coverage').exists()).toBe(false)
    expect(wrapper.find('.api-table__copy-markdown').exists()).toBe(false)
    expect(wrapper.find('.api-table__live-link').exists()).toBe(false)
  })

  it('filters rows by name, type and description', async () => {
    const wrapper = mount(ApiTable, {
      props: {
        rows: searchableRows,
        kind: 'props'
      }
    })

    await wrapper.find('input[type="search"]').setValue('禁用')

    expect(wrapper.text()).toContain('disabled')
    expect(wrapper.text()).not.toContain('modelValue')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
  })

  it('shows an empty state when no rows are registered', () => {
    const wrapper = mount(ApiTable, {
      props: {
        rows: [],
        kind: 'events'
      }
    })

    expect(wrapper.find('.api-table__empty').exists()).toBe(true)
    expect(wrapper.text()).toContain('当前组件暂未登记 events')
  })

  it('stacks the API header before its title column can collapse on narrow screens', () => {
    const styles = readFileSync('docs/.vitepress/theme/custom.css', 'utf8')
    const apiStyles = styles.slice(styles.indexOf('.api-table {'), styles.indexOf('.status-badge,'))
    const narrowScreenStyles = styles.slice(styles.indexOf('@media (max-width: 640px)'))

    expect(apiStyles).toMatch(/\.api-table__header\s*{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+minmax\(180px,\s*260px\)/s)
    expect(apiStyles).toMatch(/\.api-table__search\s*{[^}]*grid-column:\s*2/s)
    expect(apiStyles).toMatch(/\.api-table table\s*{[^}]*min-width:\s*720px/s)
    expect(narrowScreenStyles).toMatch(/\.api-table__header\s*{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s)
    expect(narrowScreenStyles).toMatch(/\.api-table__search\s*{[^}]*grid-column:\s*1[^}]*width:\s*100%/s)
  })
})
