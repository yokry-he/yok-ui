import { ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { createYokPreferences, resolveYokLocale } from '@yok-ui/core'
import { createYokVueI18nLocale } from './index'

describe('Yok UI Vue I18n 桥接', () => {
  it('根据响应式语言代码生成 Yok UI 语言包', () => {
    const locale = ref('zh-CN')
    const yokLocale = createYokVueI18nLocale(locale)

    expect(yokLocale.value.name).toBe('zh-CN')
    expect(yokLocale.value.messages['common.confirm']).toBe('确认')

    locale.value = 'ja-JP'
    expect(yokLocale.value.name).toBe('ja-JP')
    expect(yokLocale.value.messages['common.confirm']).toBe('確認')
  })

  it('支持 Vue I18n 常见的短语言代码别名', () => {
    const locale = ref('en')
    const yokLocale = createYokVueI18nLocale(locale)

    expect(yokLocale.value.name).toBe('en-US')

    locale.value = 'zh'
    expect(yokLocale.value.name).toBe('zh-CN')
  })

  it('允许业务应用按语言覆盖组件文案且不修改内置语言包', () => {
    const locale = ref('zh-CN')
    const yokLocale = createYokVueI18nLocale(locale, {
      messages: {
        'zh-CN': {
          'common.confirm': '立即确认'
        }
      }
    })

    expect(yokLocale.value.messages['common.confirm']).toBe('立即确认')

    locale.value = 'fr-FR'
    expect(yokLocale.value.name).toBe('zh-CN')
    expect(yokLocale.value.messages['common.confirm']).toBe('立即确认')
    expect(resolveYokLocale('zh-CN').messages['common.confirm']).toBe('确认')
  })

  it('接受 getter 作为语言来源，方便适配自定义 Composer 封装', () => {
    const activeLocale = ref('zh-CN')
    const yokLocale = createYokVueI18nLocale(() => activeLocale.value)

    expect(yokLocale.value.name).toBe('zh-CN')

    activeLocale.value = 'en-US'
    expect(yokLocale.value.name).toBe('en-US')
  })

  it('可以直接消费全局偏好实例的响应式语言状态', () => {
    const preferences = createYokPreferences({ storage: false, syncDom: false })
    const yokLocale = createYokVueI18nLocale(preferences.locale)

    expect(yokLocale.value.messages['common.confirm']).toBe('确认')

    preferences.setLocale('en-US')
    expect(yokLocale.value.name).toBe('en-US')
    expect(yokLocale.value.messages['common.confirm']).toBe('Confirm')
  })
})
