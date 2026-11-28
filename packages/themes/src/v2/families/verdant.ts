import { createFamilyModes } from './factory'
import type { YokThemeFamily } from '../types'

export const verdantFamily: YokThemeFamily = {
  schemaVersion: 2,
  id: 'verdant',
  label: '青岚',
  labelEn: 'Verdant',
  description: '低饱和青绿与暖色表面组成的默认生产力主题，清爽、克制且适合高频操作。',
  defaultDensity: 'standard',
  defaultFont: 'system',
  modes: createFamilyModes({
    light: {
      primary: '#147a65', primaryHover: '#0f6e5c', primaryActive: '#0b5b4d', primaryText: '#ffffff',
      accent: '#e6ad3c', page: '#fffdfa', surface: '#fbfdfc', raised: '#ffffff', mutedSurface: '#f3f8f6',
      text: '#20302b', mutedText: '#61706a', border: '#d9e6e1', code: '#f0f7f4', codeText: '#155d4e',
      focus: '#0b8068', success: '#147a59', warning: '#946300', danger: '#b83a48', info: '#256f99'
    },
    dark: {
      primary: '#52c9aa', primaryHover: '#72d8bd', primaryActive: '#99e5d1', primaryText: '#09251e',
      accent: '#f0c768', page: '#101916', surface: '#17231f', raised: '#1d2d28', mutedSurface: '#21352e',
      text: '#edf7f3', mutedText: '#a9bdb5', border: '#365249', code: '#0b1210', codeText: '#8ee0c7',
      focus: '#72e0c1', success: '#64d5a5', warning: '#f2c764', danger: '#ff8d9a', info: '#83c9ef'
    },
    'high-contrast': {
      primary: '#006b56', primaryHover: '#005345', primaryActive: '#003f35', primaryText: '#ffffff',
      accent: '#7a4d00', page: '#ffffff', surface: '#f2f2f2', raised: '#ffffff', mutedSurface: '#e8e8e8',
      text: '#000000', mutedText: '#303030', border: '#000000', code: '#ffffff', codeText: '#003f35',
      focus: '#005fcc', success: '#006b3c', warning: '#704d00', danger: '#a00018', info: '#004f80'
    }
  }, {
    radiusControl: '8px', radiusCard: '12px', shadowRaised: '0 8px 24px rgb(24 67 55 / 10%)',
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    fontSize: { caption: '12px', body: '14px', title: '20px', display: '36px' },
    lineHeight: { compact: 1.35, body: 1.6, reading: 1.8 },
    controlInline: '12px', pageSection: '32px', controlHeight: '40px'
  })
}
