import { darkSkinOptions } from './darkSkins'
import { lightSkins } from './lightSkins'
import { auroraFamily } from './aurora'
import { candyLabFamily } from './candy-lab'
import { editorialFamily } from './editorial'
import { verdantFamily } from './verdant'
import type { YokThemeFamily, YokThemePreset } from '../types'
import { deepFreeze } from '../deepFreeze'

export { auroraFamily, candyLabFamily, editorialFamily, verdantFamily }

export const themeFamilies = deepFreeze([
  verdantFamily,
  editorialFamily,
  auroraFamily,
  candyLabFamily,
  ...lightSkins
]) satisfies readonly YokThemeFamily[]

export const themePresets = deepFreeze(themeFamilies.flatMap((family) => [
  {
    id: `${family.id}-light`,
    family: family.id,
    mode: 'light' as const,
    label: `${family.label}·明亮`,
    labelEn: `${family.labelEn} Light`
  },
  {
    id: `${family.id}-dark`,
    family: family.id,
    mode: 'dark' as const,
    label: `${darkSkinOptions.find(option => option.family === family.id)?.label ?? family.label}·夜间`,
    labelEn: `${darkSkinOptions.find(option => option.family === family.id)?.en ?? family.labelEn} Dark`
  },
  {
    id: `${family.id}-high-contrast`,
    family: family.id,
    mode: 'high-contrast' as const,
    label: `${family.label}·高对比`,
    labelEn: `${family.labelEn} High Contrast`
  }
])) satisfies readonly YokThemePreset[]

export function getThemeFamily(id: YokThemeFamily['id']): YokThemeFamily {
  const family = themeFamilies.find((item) => item.id === id)
  if (!family) throw new Error(`未找到主题家族 "${id}"。`)
  return family
}
