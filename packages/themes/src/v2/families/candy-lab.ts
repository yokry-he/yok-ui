import { createFamilyModes } from './factory'
import type { YokThemeFamily } from '../types'

export const candyLabFamily: YokThemeFamily = {
  schemaVersion: 2,
  id: 'candy-lab',
  label: '糖果实验室',
  labelEn: 'Candy Lab',
  description: '圆润控件、莓果主色和柔和弹性表达组成的品牌主题，清爽可爱但不牺牲可用性。',
  defaultDensity: 'comfortable',
  defaultFont: 'rounded',
  modes: createFamilyModes({
    light: {
      primary: '#a23869', primaryHover: '#8e2d5a', primaryActive: '#762248', primaryText: '#ffffff',
      accent: '#397fc2', page: '#fffafd', surface: '#fff8fc', raised: '#ffffff', mutedSurface: '#fff0f7',
      text: '#34272e', mutedText: '#745f69', border: '#ecd8e2', code: '#f8eef7', codeText: '#79325a',
      focus: '#9c2f65', success: '#27765a', warning: '#8b6200', danger: '#b52c51', info: '#397fc2'
    },
    dark: {
      primary: '#f08db9', primaryHover: '#f5a9ca', primaryActive: '#f9c6dd', primaryText: '#3b1025',
      accent: '#82bff0', page: '#1a1117', surface: '#251922', raised: '#30202b', mutedSurface: '#3c2634',
      text: '#fff0f7', mutedText: '#d2b3c2', border: '#5a3d4b', code: '#130c11', codeText: '#f3abd0',
      focus: '#ff9ac7', success: '#78d1ad', warning: '#edc26c', danger: '#ff8bab', info: '#8acaf7'
    },
    'high-contrast': {
      primary: '#8e174f', primaryHover: '#700e3d', primaryActive: '#56072e', primaryText: '#ffffff',
      accent: '#005caa', page: '#ffffff', surface: '#f4f0f2', raised: '#ffffff', mutedSurface: '#eae3e7',
      text: '#000000', mutedText: '#303030', border: '#000000', code: '#ffffff', codeText: '#700e3d',
      focus: '#006ee6', success: '#075f3e', warning: '#684900', danger: '#a00030', info: '#005caa'
    }
  }, {
    radiusControl: '12px', radiusCard: '18px', shadowRaised: '0 14px 36px rgb(162 56 105 / 15%)',
    fontFamily: 'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", system-ui, sans-serif',
    fontSize: { caption: '12px', body: '14px', title: '21px', display: '36px' },
    lineHeight: { compact: 1.38, body: 1.62, reading: 1.75 },
    controlInline: '14px', pageSection: '36px', controlHeight: '42px'
  })
}
