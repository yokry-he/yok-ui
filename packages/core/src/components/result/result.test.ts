import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import YResult from './YResult.vue'

describe('YResult', () => {
  it('renders default info result semantics', () => {
    const wrapper = mount(YResult)

    expect(wrapper.attributes('aria-label')).toBe('结果')
    expect(wrapper.classes()).toContain('yok-result--info')
    expect(wrapper.text()).toContain('提示信息')
    expect(wrapper.text()).toContain('这里有一些需要你关注的信息。')
  })

  it('supports success status with custom title and subtitle', () => {
    const wrapper = mount(YResult, {
      props: {
        status: 'success',
        title: 'Published',
        subtitle: 'The component documentation is live.'
      }
    })

    expect(wrapper.classes()).toContain('yok-result--success')
    expect(wrapper.text()).toContain('Published')
    expect(wrapper.text()).toContain('The component documentation is live.')
  })

  it('supports http-like status presets', () => {
    const wrapper = mount(YResult, {
      props: {
        status: '404'
      }
    })

    expect(wrapper.classes()).toContain('yok-result--info')
    expect(wrapper.text()).toContain('404')
    expect(wrapper.text()).toContain('你访问的页面不存在。')
  })

  it('keeps explicit labels and copy authoritative', () => {
    const wrapper = mount(YResult, {
      props: {
        ariaLabel: 'Operation result',
        title: 'Custom title',
        subtitle: 'Custom subtitle'
      }
    })

    expect(wrapper.attributes('aria-label')).toBe('Operation result')
    expect(wrapper.text()).toContain('Custom title')
    expect(wrapper.text()).toContain('Custom subtitle')
  })

  it('supports icon and extra slots', () => {
    const wrapper = mount(YResult, {
      props: {
        status: 'warning'
      },
      slots: {
        icon: '<span>?</span>',
        extra: '<button type="button">Back home</button>'
      }
    })

    expect(wrapper.classes()).toContain('yok-result--warning')
    expect(wrapper.text()).toContain('?')
    expect(wrapper.text()).toContain('Back home')
  })

  it('uses default slot as extra fallback for copyable live examples', () => {
    const wrapper = mount(YResult, {
      props: {
        status: 'success'
      },
      slots: {
        default: '<button type="button">Open docs</button>'
      }
    })

    expect(wrapper.find('.yok-result__extra').exists()).toBe(true)
    expect(wrapper.text()).toContain('Open docs')
  })
})
