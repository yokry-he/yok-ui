import { defineComponent, h, reactive } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import YConfigProvider from './YConfigProvider.vue'
import { createDefaultYokConfig, createYokConfigContext, useYokConfig } from './context'
import { builtinYokFonts } from './fonts'

describe('Yok UI config context', () => {
  it('creates complete backward-compatible defaults', () => {
    const config = createYokConfigContext()

    expect(config.size.value).toBe('md')
    expect(config.density.value).toBe('comfortable')
    expect(config.locale.value).toBe('zh-CN')
    expect(config.direction.value).toBe('ltr')
    expect(config.namespace.value).toBe('yok')
    expect(config.theme.value).toBe('yok-light')
    expect(config.fontFamily.value).toBe(builtinYokFonts.system.family)
    expect(config.zIndex.value).toBe(2000)
    expect(config.button.value).toEqual({})
    expect(config.t('common.confirm')).toBe('确认')
  })

  it('normalizes locale objects and translates through the active locale', () => {
    const config = createYokConfigContext({ locale: 'zh-CN' })

    expect(config.locale.value).toBe('zh-CN')
    expect(config.localePack.value.name).toBe('zh-CN')
    expect(config.t('pagination.total', { total: 18 })).toBe('共 18 条')
  })

  it('reacts to option changes without rebuilding the context', () => {
    const options = reactive({
      size: 'sm' as const,
      locale: 'en-US'
    })
    const config = createYokConfigContext(options)

    expect(config.size.value).toBe('sm')
    expect(config.t('common.confirm')).toBe('Confirm')

    options.locale = 'ja-JP'
    expect(config.locale.value).toBe('ja-JP')
    expect(config.t('common.confirm')).toBe('確認')
  })

  it('merges nested component defaults without mutating the parent', () => {
    const parent = createYokConfigContext({
      button: {
        type: 'primary',
        variant: 'secondary',
        autoInsertSpace: true
      }
    })
    const child = createYokConfigContext({
      button: {
        variant: 'ghost'
      }
    }, parent)

    expect(child.button.value).toEqual({
      type: 'primary',
      variant: 'ghost',
      autoInsertSpace: true
    })
    expect(parent.button.value.variant).toBe('secondary')
  })

  it('does not invoke the lazy fallback factory when a Provider context exists', () => {
    let fallbackCalls = 0
    const Consumer = defineComponent({
      setup() {
        const config = useYokConfig(() => {
          fallbackCalls += 1
          return createDefaultYokConfig()
        })
        return () => h('output', config.locale.value)
      }
    })

    const wrapper = mount(YConfigProvider, {
      props: { locale: 'ja-JP' },
      slots: { default: () => h(Consumer) }
    })

    expect(wrapper.get('output').text()).toBe('ja-JP')
    expect(fallbackCalls).toBe(0)
  })

  it('invokes the lazy fallback factory exactly once without a Provider context', () => {
    let fallbackCalls = 0
    const Consumer = defineComponent({
      setup() {
        const config = useYokConfig(() => {
          fallbackCalls += 1
          return createYokConfigContext({ locale: 'en-US' })
        })
        return () => h('output', config.locale.value)
      }
    })

    const wrapper = mount(Consumer)

    expect(wrapper.get('output').text()).toBe('en-US')
    expect(fallbackCalls).toBe(1)
  })
})
