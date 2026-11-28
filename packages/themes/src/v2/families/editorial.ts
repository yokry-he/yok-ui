import { createFamilyModes } from './factory'
import type { YokThemeFamily } from '../types'

export const editorialFamily: YokThemeFamily = {
  schemaVersion: 2,
  id: 'editorial',
  label: '纸墨',
  labelEn: 'Editorial',
  description: '强调阅读节奏、低装饰圆角和纸张层次的编辑主题，适合文档、内容与知识产品。',
  defaultDensity: 'comfortable',
  defaultFont: 'serif',
  modes: createFamilyModes({
    light: {
      primary: '#405d78', primaryHover: '#314d68', primaryActive: '#263d53', primaryText: '#ffffff',
      accent: '#9a6732', page: '#fcfbf8', surface: '#faf9f5', raised: '#ffffff', mutedSurface: '#f1efe9',
      text: '#252b30', mutedText: '#666b6e', border: '#dcd9d2', code: '#f1f0ec', codeText: '#334b61',
      focus: '#245e93', success: '#3e704f', warning: '#856000', danger: '#a43b45', info: '#405d78'
    },
    dark: {
      primary: '#9ab9d4', primaryHover: '#b5cce0', primaryActive: '#d3e0eb', primaryText: '#172330',
      accent: '#d3a36f', page: '#181918', surface: '#212221', raised: '#292a28', mutedSurface: '#30312e',
      text: '#f3f1eb', mutedText: '#b9b6ae', border: '#4b4a45', code: '#111211', codeText: '#bfd3e3',
      focus: '#a9d1f3', success: '#93c39e', warning: '#e3bd67', danger: '#eb9299', info: '#9ab9d4'
    },
    'high-contrast': {
      primary: '#173f66', primaryHover: '#0b3155', primaryActive: '#002541', primaryText: '#ffffff',
      accent: '#704000', page: '#ffffff', surface: '#f1f1f1', raised: '#ffffff', mutedSurface: '#e6e6e6',
      text: '#000000', mutedText: '#303030', border: '#000000', code: '#ffffff', codeText: '#173f66',
      focus: '#005fcc', success: '#155d2d', warning: '#684900', danger: '#9c0018', info: '#173f66'
    }
  }, {
    radiusControl: '4px', radiusCard: '6px', shadowRaised: '0 3px 10px rgb(28 32 34 / 7%)',
    fontFamily: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
    fontSize: { caption: '12px', body: '15px', title: '21px', display: '38px' },
    lineHeight: { compact: 1.4, body: 1.68, reading: 1.9 },
    controlInline: '13px', pageSection: '40px', controlHeight: '40px'
  })
}
