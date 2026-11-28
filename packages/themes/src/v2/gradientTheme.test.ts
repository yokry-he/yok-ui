import { describe, expect, it } from 'vitest'
import { compileThemeDraft, getContrastRatio, getThemeFamily, createGradientTheme, gradientStyles } from '../index'

describe.each(['light', 'dark'] as const)('从主色生成 %s 渐变皮肤', mode => {
  it.each(['#000', '#fff', '#777777', '#ffff00', '#0000ff', '#f43885', '#54c7aa'])('%s 保持三种材质和可读的操作状态', seed => {
    const images = new Set<string>()
    for (const { id } of gradientStyles) {
      const theme = createGradientTheme(seed, id, mode)
      const { variables } = compileThemeDraft(theme, getThemeFamily(theme.family))
      const token = (key: string) => variables['--yok-' + key]
      images.add(token('semantic-surface-image'))
      for (const state of ['default', 'hover', 'active']) {
        expect(getContrastRatio(token('semantic-action-primary-text'), token('semantic-action-primary-' + state))).toBeGreaterThanOrEqual(4.5)
      }
      expect(getContrastRatio(token('semantic-action-selected-text'), token('semantic-action-selected-background'))).toBeGreaterThanOrEqual(4.5)
      expect(getContrastRatio(token('semantic-focus-ring-color'), token('semantic-surface-default'))).toBeGreaterThanOrEqual(3)
    }
    expect(images.size).toBe(3)
  })
  it('拒绝非色值输入', () => expect(() => createGradientTheme('transparent', 'prism')).toThrow())
})
