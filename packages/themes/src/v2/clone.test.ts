import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  compileThemeDefinition,
  cloneThemeData,
  createDefaultThemeDraft,
  mergeThemeDefinition,
  migrateThemeV1,
  verdantFamily,
  yokLight
} from '../index'
import type { YokThemeTokens } from '../index'
import type { YokTokenReference } from '../index'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('主题 V2 Safari 兼容深拷贝', () => {
  it('缺少 globalThis.structuredClone 时公共编译、组合和迁移 API 仍可工作', () => {
    vi.stubGlobal('structuredClone', undefined)

    const sourceDefinition = verdantFamily.modes.light
    const compiled = compileThemeDefinition(sourceDefinition)
    const merged = mergeThemeDefinition(sourceDefinition, {
      semantic: { control: { minHeight: { ref: 'primitive.spacing.controlInline' } } }
    })
    const customTheme: YokThemeTokens & { customSteps: Array<{ label: string; value: number }> } = {
      color: { ...yokLight.color },
      radius: { ...yokLight.radius },
      space: { ...yokLight.space },
      shadow: { ...yokLight.shadow },
      motion: { ...yokLight.motion },
      zIndex: { ...yokLight.zIndex },
      customSteps: [{ label: '紧凑', value: 1 }]
    }
    const draft = migrateThemeV1(customTheme)

    expect(createDefaultThemeDraft()).toMatchObject({ schemaVersion: 2 })
    expect(compiled.definition).toEqual(sourceDefinition)
    expect(compiled.definition).not.toBe(sourceDefinition)
    expect(merged.semantic.control.minHeight).toEqual({ ref: 'primitive.spacing.controlInline' })
    expect(merged.semantic.control.minHeight).not.toBe(sourceDefinition.semantic.control.minHeight)
    expect(draft.extensions?.legacy?.customSteps).toEqual([{ label: '紧凑', value: 1 }])

    const migratedSteps = draft.extensions?.legacy?.customSteps as Array<{ label: string; value: number }>
    migratedSteps[0].label = '已修改'
    expect(customTheme.customSteps[0].label).toBe('紧凑')
  })

  it('深拷贝 Token 引用、普通对象和扩展数组，且不共享嵌套引用', () => {
    const reference: YokTokenReference = { ref: 'primitive.color.brand.500' }
    const shared = { label: '共享项', value: 2 }
    const source = {
      reference,
      extensions: [shared, shared],
      enabled: true,
      empty: null
    }

    const cloned = cloneThemeData(source)

    expect(cloned).toEqual(source)
    expect(cloned).not.toBe(source)
    expect(cloned.reference).not.toBe(reference)
    expect(cloned.extensions).not.toBe(source.extensions)
    expect(cloned.extensions[0]).not.toBe(shared)
    expect(cloned.extensions[0]).not.toBe(cloned.extensions[1])
  })

  it('拒绝非有限数值、非普通对象和循环引用，并报告数据路径', () => {
    expect(() => cloneThemeData({ spacing: Number.NaN })).toThrow(/\$\.spacing.*有限数字/)
    expect(() => cloneThemeData({ createdAt: new Date() })).toThrow(/\$\.createdAt.*不支持/)

    const circular: Record<string, unknown> = {}
    circular.self = circular
    expect(() => cloneThemeData(circular)).toThrow(/\$\.self.*循环引用/)
  })
})
