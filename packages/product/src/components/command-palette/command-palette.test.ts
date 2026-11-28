import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import { YConfigProvider } from '@yok-ui/core'
import YCommandPalette from './YCommandPalette.vue'

const commands = [
  { id: 'copy', label: '复制链接' },
  { id: 'theme', label: '切换主题' }
]

function mountWithLocale(locale = 'zh-CN', props: Record<string, unknown> = {}) {
  return mount(YConfigProvider, {
    props: { locale },
    slots: {
      default: () => h(YCommandPalette, { open: true, commands, ...props })
    }
  })
}

describe('YCommandPalette', () => {
  it('filters commands and emits select', async () => {
    const wrapper = mount(YCommandPalette, {
      props: {
        open: true,
        commands: [
          { id: 'copy', label: 'Copy link' },
          { id: 'theme', label: 'Change theme' }
        ]
      }
    })

    await wrapper.get('input').setValue('theme')
    expect(wrapper.text()).toContain('Change theme')
    expect(wrapper.text()).not.toContain('Copy link')

    await wrapper.get('[data-command-id="theme"]').trigger('click')
    expect(wrapper.emitted('select')?.[0]).toEqual([{ id: 'theme', label: 'Change theme' }])
  })

  it('focuses input when opened and selects active command with keyboard', async () => {
    const commands = [
      { id: 'copy', label: 'Copy link' },
      { id: 'theme', label: 'Change theme' },
      { id: 'core', label: 'Browse core' }
    ]

    const wrapper = mount(YCommandPalette, {
      props: {
        open: true,
        commands
      },
      attachTo: document.body
    })

    await wrapper.vm.$nextTick()

    const input = wrapper.get<HTMLInputElement>('input')
    expect(document.activeElement).toBe(input.element)
    expect(input.attributes('role')).toBe('combobox')
    expect(input.attributes('aria-activedescendant')).toBe('yok-command-copy')

    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-activedescendant')).toBe('yok-command-theme')

    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('select')?.[0]).toEqual([commands[1]])
  })

  it('wraps active command and renders empty state', async () => {
    const wrapper = mount(YCommandPalette, {
      props: {
        open: true,
        commands: [
          { id: 'copy', label: 'Copy link' },
          { id: 'theme', label: 'Change theme' }
        ]
      }
    })

    const input = wrapper.get<HTMLInputElement>('input')

    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(input.attributes('aria-activedescendant')).toBe('yok-command-theme')

    await input.setValue('missing')
    expect(wrapper.text()).toContain('没有匹配的命令')

    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  it('uses Chinese-first copy and follows the global locale', async () => {
    const zhWrapper = mountWithLocale()
    const zhDialog = zhWrapper.get('[role="dialog"]')
    const zhInput = zhWrapper.get('input')

    expect(zhDialog.attributes('aria-label')).toBe('命令面板')
    expect(zhInput.attributes('placeholder')).toBe('搜索命令')
    await zhInput.setValue('missing')
    expect(zhWrapper.text()).toContain('没有匹配的命令')

    const enWrapper = mountWithLocale('en-US')
    const enInput = enWrapper.get('input')

    expect(enWrapper.get('[role="dialog"]').attributes('aria-label')).toBe('Command palette')
    expect(enInput.attributes('placeholder')).toBe('Search commands')
    await enInput.setValue('missing')
    expect(enWrapper.text()).toContain('No commands found')
  })

  it('allows product copy to override locale defaults', async () => {
    const wrapper = mountWithLocale('zh-CN', {
      ariaLabel: '快捷操作',
      placeholder: '查找操作',
      emptyText: '没有可用操作'
    })
    const input = wrapper.get('input')

    expect(wrapper.get('[role="dialog"]').attributes('aria-label')).toBe('快捷操作')
    expect(input.attributes('placeholder')).toBe('查找操作')
    await input.setValue('missing')
    expect(wrapper.text()).toContain('没有可用操作')
  })
})
