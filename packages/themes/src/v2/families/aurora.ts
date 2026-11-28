import { createFamilyModes } from './factory'
import type { YokThemeFamily } from '../types'

export const auroraFamily: YokThemeFamily = {
  schemaVersion: 2,
  id: 'aurora',
  label: '极光',
  labelEn: 'Aurora',
  description: '蓝青高亮信号与清晰代码表面组成的技术主题，适合开发者工具和数据工作台。',
  defaultDensity: 'compact',
  defaultFont: 'system',
  modes: createFamilyModes({
    light: {
      primary: '#176b87', primaryHover: '#0e5b75', primaryActive: '#07485e', primaryText: '#ffffff',
      accent: '#6e56cf', page: '#f8fbfc', surface: '#f9fcfd', raised: '#ffffff', mutedSurface: '#edf5f7',
      text: '#192d35', mutedText: '#59717a', border: '#d5e5e9', code: '#eef3f8', codeText: '#234d7a',
      focus: '#087da2', success: '#15745b', warning: '#8c6200', danger: '#b13b57', info: '#176b87'
    },
    dark: {
      primary: '#58d1e7', primaryHover: '#78dfef', primaryActive: '#9ceaf5', primaryText: '#062932',
      accent: '#b7a7ff', page: '#0c1217', surface: '#141d24', raised: '#1b2731', mutedSurface: '#22313c',
      text: '#eef7fb', mutedText: '#a7bac4', border: '#344b59', code: '#070b0f', codeText: '#85d9ff',
      focus: '#72e5fa', success: '#6bd5ac', warning: '#f0c56a', danger: '#ff8eae', info: '#72d5f0'
    },
    'high-contrast': {
      primary: '#005f7a', primaryHover: '#00475e', primaryActive: '#003447', primaryText: '#ffffff',
      accent: '#41229b', page: '#ffffff', surface: '#eef2f3', raised: '#ffffff', mutedSurface: '#e1e8ea',
      text: '#000000', mutedText: '#292929', border: '#000000', code: '#000000', codeText: '#ffffff',
      focus: '#006ee6', success: '#006446', warning: '#6d4b00', danger: '#a00028', info: '#005f7a'
    }
  }, {
    radiusControl: '6px', radiusCard: '8px', shadowRaised: '0 10px 28px rgb(11 48 64 / 12%)',
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    fontSize: { caption: '12px', body: '14px', title: '20px', display: '34px' },
    lineHeight: { compact: 1.32, body: 1.55, reading: 1.7 },
    controlInline: '11px', pageSection: '28px', controlHeight: '38px'
  })
}
