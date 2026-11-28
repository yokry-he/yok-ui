import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it } from 'vitest'
import { YConfigProvider } from '@yok-ui/core'
import YLogoCloud from './YLogoCloud.vue'

function mountWithLocale(locale = 'zh-CN', ariaLabel?: string) {
  return mount(YConfigProvider, {
    props: { locale },
    slots: {
      default: () => h(YLogoCloud, { logos: ['核心', '产品'], ariaLabel })
    }
  })
}

describe('YLogoCloud', () => {
  it('renders logos', () => {
    const wrapper = mount(YLogoCloud, {
      props: {
        title: 'Trusted by',
        logos: ['Core', 'Product', 'Admin']
      }
    })

    expect(wrapper.text()).toContain('Trusted by')
    expect(wrapper.text()).toContain('Product')
  })

  it('uses a localized accessible name and supports explicit copy', () => {
    expect(mountWithLocale().get('section').attributes('aria-label')).toBe('合作品牌')
    expect(mountWithLocale('en-US').get('section').attributes('aria-label')).toBe('Logo cloud')
    expect(mountWithLocale('zh-CN', '生态合作伙伴').get('section').attributes('aria-label')).toBe('生态合作伙伴')
  })
})
