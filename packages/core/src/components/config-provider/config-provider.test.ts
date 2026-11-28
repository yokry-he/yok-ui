import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { DeepPartial, YokThemeDefinition } from '@yok-ui/themes'
import YConfigProvider from './YConfigProvider.vue'
import { useYokConfig } from './context'
import { builtinYokFonts } from './fonts'
import { createYokPreferences } from './preferences'

const ConfigConsumer = defineComponent({
  name: 'ConfigConsumer',
  setup() {
    const config = useYokConfig()

    return () => h('output', {
      'data-size': config.size.value,
      'data-density': config.density.value,
      'data-locale': config.locale.value,
      'data-namespace': config.namespace.value,
      'data-direction': config.direction.value,
      'data-theme': config.theme.value,
      'data-theme-family': config.themeFamily.value,
      'data-theme-mode': config.themeMode.value,
      'data-theme-density': config.themeDensity.value,
      'data-theme-font': config.themeFont.value,
      'data-theme-motion': config.themeMotion.value,
      'data-theme-primary': config.themeVariables.value['--yok-semantic-action-primary-default'],
      'data-font': config.font.value,
      'data-z-index': config.zIndex.value,
      'data-button-type': config.button.value.type,
      'data-confirm-label': config.t('common.confirm')
    })
  }
})

describe('YConfigProvider', () => {
  it('provides merged global configuration to descendants', () => {
    const wrapper = mount(YConfigProvider, {
      props: {
        size: 'lg',
        density: 'compact',
        locale: 'zh-CN',
        namespace: 'yok'
      },
      slots: {
        default: () => h(ConfigConsumer)
      }
    })

    const output = wrapper.get('output')

    expect(wrapper.classes()).toContain('yok-config-provider')
    expect(wrapper.attributes('data-yok-density')).toBe('compact')
    expect(wrapper.attributes('lang')).toBe('zh-CN')
    expect(output.attributes('data-size')).toBe('lg')
    expect(output.attributes('data-density')).toBe('compact')
    expect(output.attributes('data-locale')).toBe('zh-CN')
    expect(output.attributes('data-namespace')).toBe('yok')
  })

  it('lets nested providers override only the provided fields', () => {
    const wrapper = mount(YConfigProvider, {
      props: {
        size: 'lg',
        density: 'compact',
        locale: 'zh-CN'
      },
      slots: {
        default: () => h(YConfigProvider, { size: 'sm' }, () => h(ConfigConsumer))
      }
    })

    const output = wrapper.get('output')

    expect(output.attributes('data-size')).toBe('sm')
    expect(output.attributes('data-density')).toBe('compact')
    expect(output.attributes('data-locale')).toBe('zh-CN')
  })

  it('applies locale, theme, font, token, z-index, and component defaults to one scope', () => {
    const wrapper = mount(YConfigProvider, {
      props: {
        locale: 'ja-JP',
        direction: 'auto',
        theme: 'yok-candy',
        font: 'rounded',
        zIndex: 3200,
        tokens: {
          color: { primary: '#225566' },
          radius: {},
          space: {},
          shadow: {},
          motion: {},
          zIndex: {}
        },
        button: {
          type: 'primary'
        }
      },
      slots: {
        default: () => h(ConfigConsumer)
      }
    })

    const output = wrapper.get('output')

    expect(wrapper.attributes('lang')).toBe('ja-JP')
    expect(wrapper.attributes('dir')).toBe('ltr')
    expect(wrapper.attributes('data-yok-theme')).toBe('yok-candy')
    expect(wrapper.attributes('data-yok-font')).toBe('rounded')
    expect(wrapper.attributes('style')).toContain(`--yok-font-family: ${builtinYokFonts.rounded.family}`)
    expect(wrapper.attributes('style')).toContain('--yok-z-index-base: 3200')
    expect(wrapper.attributes('style')).toContain('--yok-semantic-action-primary-default: #225566')
    expect(wrapper.attributes('style')).toContain(
      '--yok-color-primary: var(--yok-semantic-action-primary-default)'
    )
    expect(output.attributes('data-button-type')).toBe('primary')
    expect(output.attributes('data-confirm-label')).toBe('確認')
  })

  it('merges nested component defaults by field', () => {
    const wrapper = mount(YConfigProvider, {
      props: {
        button: {
          type: 'primary',
          variant: 'secondary'
        }
      },
      slots: {
        default: () => h(YConfigProvider, {
          button: {
            variant: 'ghost'
          }
        }, () => h(ConfigConsumer))
      }
    })

    const output = wrapper.get('output')

    expect(output.attributes('data-button-type')).toBe('primary')
  })

  it('accepts reactive provider props from the global preferences runtime', async () => {
    const preferences = createYokPreferences({ storage: false, syncDom: false })
    const Host = defineComponent({
      setup() {
        return () => h(YConfigProvider, preferences.providerProps.value, () => h(ConfigConsumer))
      }
    })
    const wrapper = mount(Host)

    expect(wrapper.get('.yok-config-provider').attributes('data-yok-theme')).toBe('yok-light')
    expect(wrapper.get('output').attributes('data-confirm-label')).toBe('确认')

    preferences.setTheme('yok-sakura')
    preferences.setColorMode('light')
    preferences.setLocale('ja-JP')
    preferences.setFont('rounded')
    await nextTick()

    expect(wrapper.get('.yok-config-provider').attributes('data-yok-theme')).toBe('yok-sakura')
    expect(wrapper.get('.yok-config-provider').attributes('data-yok-font')).toBe('rounded')
    expect(wrapper.get('output').attributes('data-confirm-label')).toBe('確認')
  })

  it('compiles a scoped V2 dark compact theme with overrides', () => {
    const themeOverrides: DeepPartial<YokThemeDefinition> = {
      semantic: {
        action: {
          primary: { default: '#125c4c' }
        }
      }
    }
    const snapshot = JSON.stringify(themeOverrides)
    const wrapper = mount(YConfigProvider, {
      props: {
        themeFamily: 'verdant',
        themeMode: 'dark',
        themeDensity: 'compact',
        themeFont: 'humanist',
        themeMotion: 'none',
        themeOverrides
      },
      slots: { default: () => h(ConfigConsumer) }
    })

    expect(wrapper.attributes('data-yok-theme-family')).toBe('verdant')
    expect(wrapper.attributes('data-yok-theme-mode')).toBe('dark')
    expect(wrapper.attributes('data-yok-density')).toBe('compact')
    expect(wrapper.attributes('data-yok-font')).toBe('humanist')
    expect(wrapper.attributes('data-yok-motion')).toBe('none')
    expect(wrapper.attributes('style')).toContain('--yok-semantic-action-primary-default: #125c4c')
    expect(wrapper.get('output').attributes('data-theme-primary')).toBe('#125c4c')
    expect(JSON.stringify(themeOverrides)).toBe(snapshot)
  })

  it('migrates a legacy named theme while preserving the compatibility attribute', () => {
    const wrapper = mount(YConfigProvider, {
      props: { theme: 'yok-candy' },
      slots: { default: () => h(ConfigConsumer) }
    })

    expect(wrapper.attributes('data-yok-theme')).toBe('yok-candy')
    expect(wrapper.attributes('data-yok-theme-family')).toBe('candy-lab')
    expect(wrapper.attributes('data-yok-theme-mode')).toBe('light')
    expect(wrapper.attributes('style')).toContain('--yok-semantic-action-primary-default: #9f345f')
  })

  it('gives explicit V2 theme props priority over legacy theme and tokens', () => {
    const legacyTokens = {
      color: { primary: '#ff0000' },
      radius: {},
      space: {},
      shadow: {},
      motion: {},
      zIndex: {}
    }
    const wrapper = mount(YConfigProvider, {
      props: {
        theme: 'yok-candy',
        tokens: legacyTokens,
        themeFamily: 'aurora',
        themeMode: 'dark',
        themeOverrides: {
          semantic: { action: { primary: { default: '#2468d6' } } }
        }
      },
      slots: { default: () => h(ConfigConsumer) }
    })

    expect(wrapper.attributes('data-yok-theme-family')).toBe('aurora')
    expect(wrapper.attributes('data-yok-theme-mode')).toBe('dark')
    expect(wrapper.attributes('style')).toContain('--yok-semantic-action-primary-default: #2468d6')
    expect(wrapper.attributes('style')).not.toContain('--yok-color-primary: #ff0000')
  })

  it('lets nested providers inherit the nearest compiled theme context', () => {
    const wrapper = mount(YConfigProvider, {
      props: {
        themeFamily: 'editorial',
        themeMode: 'dark',
        themeDensity: 'standard',
        themeMotion: 'expressive'
      },
      slots: {
        default: () => h(YConfigProvider, { locale: 'ja-JP' }, () => h(ConfigConsumer))
      }
    })
    const providers = wrapper.findAll('.yok-config-provider')
    const output = wrapper.get('output')

    expect(providers[1].attributes('data-yok-theme-family')).toBe('editorial')
    expect(providers[1].attributes('data-yok-theme-mode')).toBe('dark')
    expect(providers[1].attributes('data-yok-density')).toBe('standard')
    expect(providers[1].attributes('data-yok-motion')).toBe('expressive')
    expect(output.attributes('data-theme-family')).toBe('editorial')
    expect(output.attributes('data-theme-density')).toBe('standard')
    expect(output.attributes('data-theme-motion')).toBe('expressive')
  })

  it('deeply merges nested theme overrides without mutating either input', () => {
    const parentOverrides: DeepPartial<YokThemeDefinition> = {
      semantic: {
        action: { primary: { default: '#147a65', hover: '#0f6e5c' } },
        control: { minHeight: { ref: 'primitive.size.controlHeight' } }
      }
    }
    const childOverrides: DeepPartial<YokThemeDefinition> = {
      semantic: {
        action: { primary: { default: '#125c4c' } },
        control: { minHeight: { ref: 'primitive.size.touchTarget' } }
      }
    }
    const parentSnapshot = JSON.stringify(parentOverrides)
    const childSnapshot = JSON.stringify(childOverrides)
    const wrapper = mount(YConfigProvider, {
      props: { themeFamily: 'verdant', themeOverrides: parentOverrides },
      slots: {
        default: () => h(YConfigProvider, { themeOverrides: childOverrides }, () => h(ConfigConsumer))
      }
    })
    const childProvider = wrapper.findAll('.yok-config-provider')[1]

    expect(childProvider.attributes('style')).toContain('--yok-semantic-action-primary-default: #125c4c')
    expect(childProvider.attributes('style')).toContain('--yok-semantic-action-primary-hover: #0f6e5c')
    expect(childProvider.attributes('style')).toContain('--yok-semantic-control-min-height: 44px')
    expect(JSON.stringify(parentOverrides)).toBe(parentSnapshot)
    expect(JSON.stringify(childOverrides)).toBe(childSnapshot)
  })

  it('uses the child named theme defaults for both canonical and legacy variables', () => {
    const wrapper = mount(YConfigProvider, {
      props: { theme: 'yok-ocean' },
      slots: {
        default: () => h(YConfigProvider, { theme: 'yok-candy' }, () => h(ConfigConsumer))
      }
    })
    const child = wrapper.findAll<HTMLElement>('.yok-config-provider')[1].element

    expect(child.style.getPropertyValue('--yok-semantic-action-primary-default')).toBe('#9f345f')
    expect(child.style.getPropertyValue('--yok-color-primary')).toBe(
      'var(--yok-semantic-action-primary-default)'
    )
    expect(child.style.getPropertyValue('--yok-semantic-surface-default')).toBe('#fffaff')
    expect(child.style.getPropertyValue('--yok-color-surface')).toBe(
      'var(--yok-semantic-surface-default)'
    )
  })

  it('merges local legacy tokens into the effective inherited theme once', () => {
    const localTokens = {
      color: { primary: '#2457c5' },
      radius: {},
      space: {},
      shadow: {},
      motion: {},
      zIndex: {}
    }
    const snapshot = JSON.stringify(localTokens)
    const wrapper = mount(YConfigProvider, {
      props: { theme: 'yok-ocean' },
      slots: {
        default: () => h(YConfigProvider, { tokens: localTokens }, () => h(ConfigConsumer))
      }
    })
    const child = wrapper.findAll<HTMLElement>('.yok-config-provider')[1].element

    expect(child.style.getPropertyValue('--yok-semantic-action-primary-default')).toBe('#2457c5')
    expect(child.style.getPropertyValue('--yok-color-primary')).toBe(
      'var(--yok-semantic-action-primary-default)'
    )
    expect(child.style.getPropertyValue('--yok-semantic-surface-default')).toBe('#fbfdff')
    expect(JSON.stringify(localTokens)).toBe(snapshot)
  })

  it('applies zIndex to canonical variables and keeps legacy variables as aliases', () => {
    const wrapper = mount(YConfigProvider, {
      props: { zIndex: 4100 },
      slots: { default: '<button>layer</button>' }
    })
    const style = (wrapper.element as HTMLElement).style

    expect(style.getPropertyValue('--yok-primitive-z-index-tooltip')).toBe('4100')
    expect(style.getPropertyValue('--yok-primitive-z-index-floating')).toBe('4200')
    expect(style.getPropertyValue('--yok-primitive-z-index-drawer')).toBe('5000')
    expect(style.getPropertyValue('--yok-primitive-z-index-modal')).toBe('5100')
    expect(style.getPropertyValue('--yok-primitive-z-index-toast')).toBe('6100')
    expect(style.getPropertyValue('--yok-zIndex-modal')).toBe('var(--yok-primitive-z-index-modal)')
    expect(style.getPropertyValue('--yok-zIndex-popover')).toBe('var(--yok-primitive-z-index-floating)')
  })
  it('切换家族和局部模式时保留原始家族排版与控件高度', async () => {
    const wrapper = mount(YConfigProvider, {
      props: { themeFamily: 'candy-lab' },
      slots: { default: () => h(YConfigProvider, { themeMode: 'dark' }) }
    })
    const assertScopes = (font: string, density: string, height: string) => {
      for (const scope of wrapper.findAll<HTMLElement>('.yok-config-provider')) {
        expect(scope.attributes('data-yok-font')).toBe(font)
        expect(scope.attributes('data-yok-density')).toBe(density)
        expect(scope.element.style.getPropertyValue('--yok-primitive-size-control-height')).toBe(height)
      }
    }
    assertScopes('rounded', 'comfortable', '42px')
    await wrapper.setProps({ themeFamily: 'aurora' })
    assertScopes('system', 'compact', '38px')
    await wrapper.setProps({ themeDensity: 'comfortable', themeFont: 'mono' })
    assertScopes('mono', 'comfortable', '48px')
  })

  it('在 V2 作用域及其后代保留显式自定义字体栈', () => {
    const font = '"Demo UI", sans-serif'
    const wrapper = mount(YConfigProvider, {
      props: { themeFamily: 'candy-lab', font },
      slots: { default: () => h(YConfigProvider, { themeMode: 'dark' }) }
    })
    for (const scope of wrapper.findAll<HTMLElement>('.yok-config-provider')) {
      expect(scope.attributes('data-yok-font')).toBe(font)
      expect(scope.element.style.getPropertyValue('--yok-font-family')).toBe(font)
      expect(scope.element.style.getPropertyValue('--yok-primitive-typography-font-family')).toBe(font)
    }
  })

  it('旧主题下仅调整动效时保留实际旧皮肤', () => {
    const wrapper = mount(YConfigProvider, {
      props: { theme: 'yok-sakura' },
      slots: { default: () => h(YConfigProvider, { themeMotion: 'none' }) }
    })
    const [outer, inner] = wrapper.findAll<HTMLElement>('.yok-config-provider')
    expect(inner.element.style.getPropertyValue('--yok-semantic-action-primary-default')).toBe(
      outer.element.style.getPropertyValue('--yok-semantic-action-primary-default')
    )
    expect(inner.attributes('data-yok-motion')).toBe('none')
  })

  it('V2 深色主题内的稀疏旧 tokens 仅覆盖指定值，紧凑密度传递给旧控件', () => {
    const wrapper = mount(YConfigProvider, {
      props: { themeFamily: 'aurora', themeMode: 'dark', themeOverrides: {
        semantic: { action: { primary: { default: '#997744' } } }
      } },
      slots: {
        default: () => h(YConfigProvider, {
          tokens: { color: { primary: '#224477' }, radius: {}, space: {}, shadow: {}, motion: {}, zIndex: {} }
        }, () => h(ConfigConsumer))
      }
    })
    const [outer, inner] = wrapper.findAll<HTMLElement>('.yok-config-provider')
    expect(inner.attributes('data-yok-theme-family')).toBe('aurora')
    expect(inner.attributes('data-yok-theme-mode')).toBe('dark')
    expect(inner.get('output').attributes('data-density')).toBe('compact')
    expect(inner.element.style.getPropertyValue('--yok-semantic-action-primary-default')).toBe('#224477')
    expect(inner.element.style.getPropertyValue('--yok-semantic-surface-default')).toBe(
      outer.element.style.getPropertyValue('--yok-semantic-surface-default')
    )
  })

  it('全局旧皮肤不污染局部重新选择的 V2 家族', () => {
    const prefs = createYokPreferences({ storage: false })
    prefs.setTheme('yok-sakura')
    const wrapper = mount(YConfigProvider, {
      props: prefs.providerProps.value,
      slots: { default: () => h(YConfigProvider, { themeFamily: 'aurora' }) }
    })
    const [outer, inner] = wrapper.findAll<HTMLElement>('.yok-config-provider')
    expect(outer.element.style.getPropertyValue('--yok-semantic-action-primary-default')).toBe('#a73561')
    expect(inner.element.style.getPropertyValue('--yok-semantic-action-primary-default')).toBe('#176b87')
  })

})
