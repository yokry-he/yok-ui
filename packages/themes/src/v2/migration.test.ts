import { describe, expect, it } from 'vitest'
import {
  builtinThemes,
  compileThemeDraft,
  createDefaultThemeDraft,
  createLegacyVariableAliases,
  createThemeVars,
  getThemeFamily,
  migrateThemeV1,
  resolveLegacyThemeName,
  themeFamilies,
  toKebabCase,
  yokCandy,
  yokClean,
  yokForest,
  yokInk,
  yokLavender,
  yokLight,
  yokMint,
  yokOcean,
  yokPeach,
  yokSakura,
  yokSlate,
  yokSunrise
} from '../index'
import type { YokThemeName, YokThemeTokens } from '../index'

const expectedMappings: Record<YokThemeName, string> = {
  'yok-light': 'verdant/light',
  'yok-clean': 'editorial/light',
  'yok-candy': 'candy-lab/light',
  'yok-mint': 'verdant/light',
  'yok-ocean': 'aurora/light',
  'yok-sakura': 'candy-lab/light',
  'yok-lavender': 'candy-lab/light',
  'yok-sunrise': 'candy-lab/light',
  'yok-forest': 'verdant/light',
  'yok-ink': 'aurora/dark',
  'yok-peach': 'candy-lab/light',
  'yok-slate': 'editorial/light'
}

const themesByName: Record<YokThemeName, YokThemeTokens> = {
  'yok-light': yokLight,
  'yok-clean': yokClean,
  'yok-candy': yokCandy,
  'yok-mint': yokMint,
  'yok-ocean': yokOcean,
  'yok-sakura': yokSakura,
  'yok-lavender': yokLavender,
  'yok-sunrise': yokSunrise,
  'yok-forest': yokForest,
  'yok-ink': yokInk,
  'yok-peach': yokPeach,
  'yok-slate': yokSlate
}

function kebabLegacyVariableName(variableName: string): string {
  return `--yok-${variableName.slice('--yok-'.length).split('-').map(toKebabCase).join('-')}`
}

describe('主题 V1 兼容迁移', () => {
  it('完整映射十二个旧主题名称', () => {
    expect(builtinThemes).toHaveLength(12)
    for (const theme of builtinThemes) {
      const selection = resolveLegacyThemeName(theme.name)
      expect(`${selection.family}/${selection.mode}`).toBe(expectedMappings[theme.name])
    }
  })

  it('逐一迁移十二个旧主题并保留品牌色、强调色与表面色', () => {
    for (const theme of builtinThemes) {
      const source = themesByName[theme.name]
      const snapshot = JSON.parse(JSON.stringify(source)) as YokThemeTokens
      const draft = migrateThemeV1(source, theme.name)
      const compiled = compileThemeDraft(draft, getThemeFamily(draft.family))

      expect(`${draft.family}/${draft.mode}`).toBe(expectedMappings[theme.name])
      expect(compiled.variables['--yok-semantic-action-primary-default']).toBe(source.color.primary)
      expect(compiled.variables['--yok-primitive-color-brand-soft']).toBe(source.color.primarySoft)
      expect(compiled.variables['--yok-primitive-color-accent-pink']).toBe(source.color.accentPink)
      expect(compiled.variables['--yok-primitive-color-accent-blue']).toBe(source.color.accentBlue)
      expect(compiled.variables['--yok-primitive-color-accent-yellow']).toBe(source.color.accentYellow)
      expect(compiled.variables['--yok-semantic-surface-default']).toBe(source.color.surface)
      expect(compiled.variables['--yok-semantic-surface-muted']).toBe(source.color.surfaceMuted)

      const aliases = createLegacyVariableAliases()
      for (const [legacyVariable, legacyValue] of Object.entries(createThemeVars(source))) {
        const canonicalVariable = aliases[legacyVariable].slice(4, -1)
        expect(
          compiled.variables[canonicalVariable],
          `${theme.name} 的 ${legacyVariable} 迁移值不一致`
        ).toBe(legacyValue)
      }

      expect(source).toEqual(snapshot)
    }
  })

  it('把未知自定义键放入扩展并给出迁移警告', () => {
    const custom = structuredClone(yokLight) as YokThemeTokens & { customBrand: { sparkle: string } }
    custom.customBrand = { sparkle: 'yes' }
    const draft = migrateThemeV1(custom)

    expect(draft.extensions?.legacy).toEqual({ customBrand: { sparkle: 'yes' } })
    expect(draft.warnings?.[0]).toContain('customBrand')
  })

  it('生成指向规范变量的 camelCase 与 kebab-case 旧别名', () => {
    const aliases = createLegacyVariableAliases()

    expect(aliases['--yok-color-textMuted']).toBe('var(--yok-semantic-text-muted)')
    expect(aliases['--yok-color-text-muted']).toBe('var(--yok-semantic-text-muted)')
    expect(aliases['--yok-color-primarySoft']).toBe('var(--yok-primitive-color-brand-soft)')
    expect(aliases['--yok-color-primary-soft']).toBe('var(--yok-primitive-color-brand-soft)')
    expect(aliases['--yok-space-4']).toBe('var(--yok-primitive-spacing-4)')
    expect(aliases['--yok-shadow-soft']).toBe('var(--yok-primitive-shadow-raised)')
    expect(aliases['--yok-shadow-pop']).toBe('var(--yok-primitive-shadow-overlay)')
    expect(aliases['--yok-motion-fast']).toBe('var(--yok-primitive-motion-transition-fast)')
    expect(aliases['--yok-zIndex-modal']).toBe('var(--yok-primitive-z-index-modal)')
    expect(aliases['--yok-z-index-modal']).toBe('var(--yok-primitive-z-index-modal)')
  })

  it('为完整 V1 Token 面生成可解析的规范变量别名', () => {
    const aliases = createLegacyVariableAliases()
    const compiled = compileThemeDraft(migrateThemeV1(yokLight), getThemeFamily('verdant'))
    const legacyVariables = Object.keys(createThemeVars(yokLight))

    for (const legacyVariable of legacyVariables) {
      const kebabVariable = kebabLegacyVariableName(legacyVariable)
      const aliasNames = new Set([legacyVariable, kebabVariable])

      for (const aliasName of aliasNames) {
        const aliasValue = aliases[aliasName]
        expect(aliasValue, `${aliasName} 缺少兼容别名`).toMatch(/^var\(--yok-[^)]+\)$/)

        const canonicalVariable = aliasValue.slice(4, -1)
        expect(compiled.variables, `${aliasName} 指向不存在的 ${canonicalVariable}`).toHaveProperty(canonicalVariable)
      }
    }
  })

  it('所有兼容别名目标都存在于四家族的全部原生模式', () => {
    const aliases = createLegacyVariableAliases()
    const canonicalVariables = new Set(Object.values(aliases).map((value) => value.slice(4, -1)))

    for (const family of themeFamilies) {
      for (const mode of ['light', 'dark', 'high-contrast'] as const) {
        const compiled = compileThemeDraft({
          ...createDefaultThemeDraft(),
          family: family.id,
          mode
        }, family)

        for (const canonicalVariable of canonicalVariables) {
          expect(
            compiled.variables,
            `${family.id}/${mode} 缺少兼容目标 ${canonicalVariable}`
          ).toHaveProperty(canonicalVariable)
        }
      }
    }
  })

  it('把旧动效完整值迁移为 transition，同时保持 duration 为纯时长', () => {
    const draft = migrateThemeV1(yokLight)
    const compiled = compileThemeDraft(draft, getThemeFamily(draft.family))

    expect(compiled.variables['--yok-primitive-motion-transition-fast']).toBe('120ms ease')
    expect(compiled.variables['--yok-primitive-motion-transition-normal']).toBe('180ms ease')
    expect(compiled.variables['--yok-primitive-motion-duration-fast']).toBe('120ms')
    expect(compiled.variables['--yok-primitive-motion-duration-normal']).toBe('180ms')
  })

  it('无法可靠解析旧动效时保留 transition、沿用家族 duration 并给出中文警告', () => {
    const custom = JSON.parse(JSON.stringify(yokLight)) as YokThemeTokens
    custom.motion.fast = 'var(--legacy-speed) ease'
    const snapshot = JSON.parse(JSON.stringify(custom)) as YokThemeTokens
    const draft = migrateThemeV1(custom)
    const compiled = compileThemeDraft(draft, getThemeFamily(draft.family))

    expect(compiled.variables['--yok-primitive-motion-transition-fast']).toBe('var(--legacy-speed) ease')
    expect(compiled.variables['--yok-primitive-motion-duration-fast']).toBe('120ms')
    expect(draft.warnings).toContain('旧主题 Token "motion.fast" 无法可靠抽取纯时长；完整值已保留在 transition，duration 沿用主题家族默认值。')
    expect(custom).toEqual(snapshot)
  })

  it('递归保留已知分组内所有未映射 Token，并且不重复已映射键', () => {
    const custom = JSON.parse(JSON.stringify(yokLight)) as YokThemeTokens & {
      color: YokThemeTokens['color'] & { brandAlt: string }
      space: YokThemeTokens['space'] & { 7: string }
      zIndex: YokThemeTokens['zIndex'] & { commandPalette: string }
    }
    custom.color.brandAlt = '#123456'
    custom.space[7] = '28px'
    custom.zIndex.commandPalette = '2500'
    const snapshot = JSON.parse(JSON.stringify(custom))

    const draft = migrateThemeV1(custom)

    expect(draft.extensions?.legacy).toEqual({
      color: { brandAlt: '#123456' },
      space: { 7: '28px' },
      zIndex: { commandPalette: '2500' }
    })
    expect(draft.extensions?.legacy?.color).not.toHaveProperty('primary')
    expect(draft.warnings).toEqual(expect.arrayContaining([
      expect.stringContaining('color.brandAlt'),
      expect.stringContaining('space.7'),
      expect.stringContaining('zIndex.commandPalette')
    ]))
    expect(custom).toEqual(snapshot)
  })

  it('保持旧 createThemeVars 的输出行为不变', () => {
    expect(createThemeVars(yokLight)['--yok-color-primary']).toBe(yokLight.color.primary)
    expect(createThemeVars(yokLight)['--yok-color-textMuted']).toBe(yokLight.color.textMuted)
  })
})

it('lets sparse legacy motion inherit the family defaults', () => {
  const draft = migrateThemeV1({ ...yokLight, motion: {} })
  const compiled = compileThemeDraft(draft, getThemeFamily(draft.family))
  expect(compiled.variables['--yok-primitive-motion-duration-fast']).toBe('120ms')
  expect(draft.warnings ?? []).toHaveLength(0)
})
