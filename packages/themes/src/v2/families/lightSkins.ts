import { mergeThemeDefinition } from '../composition'
import type { YokThemeFamily } from '../types'
import { styleDarkSkin } from './darkSkins'
import { verdantFamily } from './verdant'

// 每项依次为家族标识、中文名、英文名、主操作色、强调文字色和浅色选中背景。
const palettes = [
  ['glacier', '冰川蓝', 'Glacier', '#4c68e4', '#283e97', '#e7ecff'],
  ['sea-salt', '海盐青', 'Sea Salt', '#74e0cf', '#14584f', '#cdf6ed'],
  ['iris', '鸢尾紫', 'Iris', '#aaacff', '#423a80', '#eae9ff'],
  ['silver', '雾银', 'Silver', '#e2e6ec', '#394453', '#edf0f4'],
  ['citrus', '香柚黄', 'Citrus', '#d6ef6a', '#465918', '#eef7bd'],
  ['apricot', '杏汽水', 'Apricot', '#ffb389', '#753a1d', '#ffecdf'],
  ['lagoon', '浅泻湖', 'Lagoon', '#78d9f4', '#16546b', '#dcf5fc'],
  ['petal', '花瓣粉', 'Petal', '#f5acc9', '#73314e', '#fce6ef'],
  ['pistachio', '开心果', 'Pistachio', '#b6e29e', '#365327', '#e7f5df'],
  ['pearl', '浅珠光', 'Pearl', '#c4c9ff', '#51437d', '#eae6ff'],
  ['sand', '燕麦砂', 'Sand', '#e9dac1', '#58452e', '#f6eee2'],
  ['guava', '番石榴', 'Guava', '#ff948d', '#782f32', '#ffe7e4']
] as const

export type LightSkinId = typeof palettes[number][0]
export const lightSkinIds: readonly LightSkinId[] = Object.freeze(palettes.map(([id]) => id))
export const lightSkins: YokThemeFamily[] = palettes.map(([id, label, labelEn, primary, ink, tint]) => {
  const pearl = id === 'pearl'
  const foreground = id === 'glacier' ? '#ffffff' : '#17232b'
  const light = mergeThemeDefinition(verdantFamily.modes.light, {
    primitive: {
      color: {
        brand: { 500: primary, 600: primary, 700: primary, soft: tint },
        accent: { blue: primary, pink: primary },
        neutral: { page: '#f7f8fa', surface: '#fefefe', raised: '#ffffff', muted: '#f0f2f4',
          text: '#202832', mutedText: '#53616c', border: '#d4dae1' }
      },
      shadow: { raised: '0 3px 12px rgb(32 45 60 / 8%)', overlay: pearl
        ? '0 0 0 1px #c4c9ff, 0 8px 28px rgb(78 82 142 / 18%)' : '0 10px 32px rgb(33 54 65 / 14%)' }
    },
    semantic: {
      action: {
        primary: { text: foreground, hover: `color-mix(in srgb, ${primary} 93%, black)`,
          active: `color-mix(in srgb, ${primary} 86%, black)` },
        selected: { background: tint, text: ink },
        secondary: { background: '#ffffff', text: '#202832' }
      },
      text: { inverse: foreground, link: ink },
      focus: { ringColor: ink }
    },
    components: {
      button: { primaryShadow: 'none', primaryImage: pearl ? 'linear-gradient(115deg, #bdeaff, #c4c9ff 78%)' : 'none' },
      tag: { neutralText: '#47525d', neutralBackground: '#eff1f3' }
    }
  })
  // 在深色表面使用明亮主色和深色前景；高对比模式使用既有的实色无光效方案。
  const dark = mergeThemeDefinition(verdantFamily.modes.dark, {
    primitive: { color: { brand: { 500: primary, 600: primary, 700: primary, soft: ink } } },
    semantic: { action: { primary: { text: foreground }, selected: { text: '#ffffff', background: ink } },
      focus: { ringColor: primary }, text: { link: tint } }
  })
  return { ...verdantFamily, id, label, labelEn, description: label + '浅色控件与同色系标签。',
    modes: { light, dark: styleDarkSkin(id, dark), 'high-contrast': verdantFamily.modes['high-contrast'] } }
})
