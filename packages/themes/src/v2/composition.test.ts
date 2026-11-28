import { describe, expect, it } from 'vitest'
import {
  compileThemeDraft,
  composeThemeDraft,
  createDefaultThemeDraft,
  mergeThemeDefinition,
  mergeThemeOverrides
} from '../index'
import type { YokThemeDefinition, YokThemeDraft, YokThemeFamily } from '../index'

function createModeDefinition(): YokThemeDefinition {
  return {
    primitive: {
      color: {},
      typography: {
        fontFamily: 'Original Sans',
        fontSize: { body: '16px' }
      },
      spacing: { controlInline: '12px', pageSection: '32px' },
      size: { controlHeight: '40px' },
      radius: {},
      shadow: {},
      border: {},
      motion: {
        duration: {
          fast: '120ms', normal: '180ms', slow: '280ms', feedback: '180ms', brand: '280ms'
        },
        transition: { fast: '120ms ease', normal: '180ms ease' },
        distance: { feedback: '4px', brand: '8px' },
        easing: { standard: 'ease', expressive: 'cubic-bezier(.2,.8,.2,1)' }
      },
      zIndex: {}
    },
    semantic: {
      page: { sectionGap: { ref: 'primitive.spacing.pageSection' } },
      surface: {},
      text: {},
      action: {},
      status: {},
      border: {},
      focus: {},
      code: {},
      control: {
        minHeight: { ref: 'primitive.size.controlHeight' },
        inlinePadding: { ref: 'primitive.spacing.controlInline' }
      }
    }
  }
}

const testFamily: YokThemeFamily = {
  schemaVersion: 2,
  id: 'verdant',
  label: '青岚',
  labelEn: 'Verdant',
  description: '组合算法测试主题。',
  modes: {
    light: createModeDefinition(),
    dark: createModeDefinition(),
    'high-contrast': createModeDefinition()
  }
}

describe('主题 V2 组合算法', () => {
  it('按家族模式、密度、字体、动效、用户覆盖的顺序编译', () => {
    const compiled = compileThemeDraft({
      ...createDefaultThemeDraft(),
      density: 'compact',
      font: 'rounded',
      motion: 'none',
      overrides: { semantic: { control: { minHeight: '41px' } } }
    }, testFamily)

    expect(compiled.variables['--yok-semantic-control-min-height']).toBe('41px')
    expect(compiled.variables['--yok-primitive-motion-duration-normal']).toBe('180ms')
    expect(compiled.variables['--yok-primitive-motion-duration-feedback']).toBe('0ms')
    expect(compiled.variables['--yok-primitive-typography-font-family']).toContain('ui-rounded')
  })

  it.each([
    ['compact', '32px', '8px', '24px'],
    ['standard', '40px', '12px', '32px'],
    ['comfortable', '48px', '16px', '40px']
  ] as const)('应用 %s 密度且不改变字体尺寸', (density, height, padding, sectionGap) => {
    const compiled = compileThemeDraft({
      ...createDefaultThemeDraft(),
      density
    }, testFamily)

    expect(compiled.variables['--yok-primitive-size-control-height']).toBe(height)
    expect(compiled.variables['--yok-primitive-spacing-control-inline']).toBe(padding)
    expect(compiled.variables['--yok-primitive-spacing-page-section']).toBe(sectionGap)
    expect(compiled.variables['--yok-primitive-typography-font-size-body']).toBe('16px')
  })

  it.each([
    ['none', '0ms', '0ms', '0px'],
    ['subtle', '180ms', '280ms', '4px'],
    ['expressive', '260ms', '420ms', '6px']
  ] as const)('应用 %s 动效且不改变通用时长与布局尺寸', (motion, feedbackDuration, brandDuration, feedbackDistance) => {
    const compiled = compileThemeDraft({
      ...createDefaultThemeDraft(),
      motion
    }, testFamily)

    expect(compiled.variables['--yok-primitive-motion-duration-fast']).toBe('120ms')
    expect(compiled.variables['--yok-primitive-motion-duration-normal']).toBe('180ms')
    expect(compiled.variables['--yok-primitive-motion-duration-slow']).toBe('280ms')
    expect(compiled.variables['--yok-primitive-motion-transition-fast']).toBe('120ms ease')
    expect(compiled.variables['--yok-primitive-motion-transition-normal']).toBe('180ms ease')
    expect(compiled.variables['--yok-primitive-motion-duration-feedback']).toBe(feedbackDuration)
    expect(compiled.variables['--yok-primitive-motion-duration-brand']).toBe(brandDuration)
    expect(compiled.variables['--yok-primitive-motion-distance-feedback']).toBe(feedbackDistance)
    expect(compiled.variables['--yok-primitive-size-control-height']).toBe('40px')
  })

  it('拒绝草稿与传入家族不匹配，避免静默编译错误主题', () => {
    expect(() => compileThemeDraft({
      ...createDefaultThemeDraft(),
      family: 'editorial'
    }, testFamily)).toThrow(/主题家族不匹配/)
  })

  it('严格按家族、密度、字体、动效、用户覆盖的优先级覆盖对应 Token', () => {
    const draft: YokThemeDraft = {
      ...createDefaultThemeDraft(),
      density: 'compact',
      font: 'rounded',
      motion: 'expressive',
      overrides: {
        primitive: {
          spacing: { controlInline: '7px' },
          typography: { fontFamily: 'Override Sans' },
          motion: { duration: { feedback: '777ms' } }
        }
      }
    }

    const definition = composeThemeDraft(draft, testFamily)

    expect(definition.primitive.spacing.controlInline).toBe('7px')
    expect(definition.primitive.spacing.pageSection).toBe('24px')
    expect(definition.primitive.typography.fontFamily).toBe('Override Sans')
    expect(definition.primitive.motion.duration).toMatchObject({
      normal: '180ms',
      feedback: '777ms',
      brand: '420ms'
    })
  })

  it('深度合并不修改输入，并将 Token 引用视为不可拆分的叶子值', () => {
    const definition = createModeDefinition()
    const patch = {
      semantic: {
        control: {
          minHeight: { ref: 'primitive.spacing.controlInline' }
        }
      }
    } as const
    const definitionSnapshot = structuredClone(definition)
    const patchSnapshot = structuredClone(patch)

    const merged = mergeThemeDefinition(definition, patch)

    expect(merged.semantic.control.minHeight).toEqual({ ref: 'primitive.spacing.controlInline' })
    expect(definition).toEqual(definitionSnapshot)
    expect(patch).toEqual(patchSnapshot)
    expect(merged).not.toBe(definition)
    expect(merged.semantic.control.minHeight).not.toBe(patch.semantic.control.minHeight)
  })

  it('合并可选主题覆盖时保留父级分支、子级叶子优先且不修改输入', () => {
    const parent = {
      semantic: {
        action: {
          primary: { default: '#147a65', hover: '#0f6e5c' }
        },
        control: { minHeight: { ref: 'primitive.size.controlHeight' } }
      }
    } as const
    const child = {
      semantic: {
        action: { primary: { default: '#125c4c' } },
        control: { minHeight: { ref: 'primitive.size.touchTarget' } }
      }
    } as const
    const parentSnapshot = JSON.stringify(parent)
    const childSnapshot = JSON.stringify(child)

    const merged = mergeThemeOverrides(parent, child)

    expect(merged.semantic?.action?.primary).toEqual({
      default: '#125c4c',
      hover: '#0f6e5c'
    })
    expect(merged.semantic?.control?.minHeight).toEqual({ ref: 'primitive.size.touchTarget' })
    expect(JSON.stringify(parent)).toBe(parentSnapshot)
    expect(JSON.stringify(child)).toBe(childSnapshot)
    expect(merged.semantic?.control?.minHeight).not.toBe(child.semantic.control.minHeight)
  })
})
