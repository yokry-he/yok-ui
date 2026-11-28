import { describe, expect, it } from 'vitest'
import { compileThemeDraft, createDefaultThemeDraft, darkSkinOptions, getContrastRatio, getThemeFamily, lightSkinIds } from '../../index'

describe('浅色皮肤的基础控件契约', () => {
  it.each(lightSkinIds)('%s 的按钮、已选项和中性标签文字可读', family => {
    const { variables } = compileThemeDraft({ ...createDefaultThemeDraft(), family }, getThemeFamily(family))
    for (const [ink, fill] of [
      ['semantic-action-primary-text', 'semantic-action-primary-default'],
      ['semantic-action-selected-text', 'semantic-action-selected-background'],
      ['components-tag-neutral-text', 'components-tag-neutral-background']
    ]) {
      expect(getContrastRatio(variables['--yok-' + ink], variables['--yok-' + fill])).toBeGreaterThanOrEqual(4.5)
    }
    expect(getContrastRatio(variables['--yok-semantic-focus-ring-color'], variables['--yok-semantic-surface-default'])).toBeGreaterThanOrEqual(3)
  })
})

describe('暗色皮肤', () => {
  it.each(darkSkinOptions)('$label 的表面、文本与键盘焦点可辨', ({ family }) => {
    const { variables: v } = compileThemeDraft({ ...createDefaultThemeDraft(), family, mode: 'dark' }, getThemeFamily(family))
    for (const [text, fill] of [
      ['semantic-action-primary-text', 'semantic-action-primary-default'],
      ['semantic-action-primary-text', 'semantic-action-primary-hover'],
      ['semantic-action-selected-text', 'semantic-action-selected-background'],
      ['components-tag-neutral-text', 'components-tag-neutral-background'],
      ['semantic-text-muted', 'semantic-surface-raised']
    ]) expect(getContrastRatio(v['--yok-' + text], v['--yok-' + fill])).toBeGreaterThanOrEqual(4.5)
    expect(getContrastRatio(v['--yok-semantic-focus-ring-color'], v['--yok-semantic-surface-default'])).toBeGreaterThanOrEqual(3)
    expect(v['--yok-semantic-page-background']).not.toBe(v['--yok-semantic-surface-raised'])
  })
})

describe('静态渐变皮肤', () => {
  it.each(['glacier', 'lagoon', 'guava'] as const)('%s 的主按钮两端都与文字形成对比', family => {
    const { variables: v } = compileThemeDraft({ ...createDefaultThemeDraft(), family, mode: 'dark' }, getThemeFamily(family))
    const gradient = v['--yok-components-button-primary-image']
    expect(gradient).toContain('linear-gradient')
    const end = gradient.match(/#[a-f0-9]{6}/i)?.[0]
    expect(end).toBeTruthy()
    expect(getContrastRatio(v['--yok-semantic-action-primary-text'], end!)).toBeGreaterThanOrEqual(4.5)
    expect(v['--yok-semantic-surface-image']).toContain('linear-gradient')
    expect(v['--yok-semantic-focus-halo']).not.toBe('none')
    const contrast = compileThemeDraft({ ...createDefaultThemeDraft(), family, mode: 'high-contrast' }, getThemeFamily(family))
    expect(contrast.variables['--yok-semantic-surface-image']).toBe('none')
    expect(contrast.variables['--yok-components-button-primary-image']).toBe('none')
  })
})
