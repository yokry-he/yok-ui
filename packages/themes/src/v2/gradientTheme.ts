import { getContrastRatio } from '../contrast'
import { createDefaultThemeDraft } from './defaults'
import type { YokThemeDraft } from './types'

export const gradientStyles = [
  { id: 'prism', family: 'glacier', label: '星棱', detail: '斜切光面 · 清晰棱线' },
  { id: 'tide', family: 'lagoon', label: '潮汐玻璃', detail: '环形波纹 · 柔亮边缘' },
  { id: 'dusk', family: 'guava', label: '绯霞', detail: '水平暮光 · 哑光表面' }
] as const
export const lightGradientStyles = [
  { id: 'prism', family: 'glacier', label: '折光白', detail: '瓷白底色 · 斜面折光' },
  { id: 'tide', family: 'lagoon', label: '水雾', detail: '淡彩水纹 · 柔圆边缘' },
  { id: 'dusk', family: 'guava', label: '晨笺', detail: '暖纸底色 · 水平染边' }
] as const
export type GradientStyle = typeof gradientStyles[number]['id']

function mix(a: string, b: string, weight: number) {
  const channels = [1, 3, 5].map(i => {
    const channel = (hex: string) => parseInt(hex.slice(i, i + 2), 16)
    return Math.round(channel(a) * (1 - weight) + channel(b) * weight).toString(16).padStart(2, '0')
  })
  return '#' + channels.join('')
}

/** 从一个 sRGB 主色生成可序列化的主题草稿，省略模式时沿用暗色。 */
export function createGradientTheme(seed: string, style: GradientStyle, mode: 'light' | 'dark' = 'dark'): YokThemeDraft {
  if (!/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(seed)) throw new TypeError('主题色须使用 #RGB 或 #RRGGBB')
  const recipe = gradientStyles.find(item => item.id === style)
  if (!recipe) throw new TypeError('未知渐变风格')
  seed = seed.toLowerCase()
  const color = seed.length === 4 ? '#' + [...seed.slice(1)].map(c => c + c).join('') : seed
  const companion = '#' + color.slice(3) + color.slice(1, 3)
  const light = mode === 'light'
  const paper = style === 'dusk' ? '#fff8ee' : '#ffffff'
  const page = light ? mix(paper, color, .07) : mix('#0a0c11', color, .07)
  const surface = light ? mix(paper, color, .025) : mix('#191c24', color, .12)
  const raised = light ? '#ffffff' : mix('#262932', color, .14)
  const tint = mix(surface, color, light ? .16 : .23)
  const ink = light ? mix(color, '#102028', .74) : mix(color, '#ffffff', .82)
  const focus = light ? mix(color, '#12212a', .60) : mix(color, '#ffffff', .65)
  const base = light ? color : getContrastRatio(color, surface) < 3 ? mix(color, '#ffffff', .42) : color
  const white = getContrastRatio(base, '#ffffff') > getContrastRatio(base, '#000000')
  const text = white ? '#ffffff' : '#000000'
  // 对接近纯白的底色向暗端取阶；检查最远端即可约束整条单调插值的对比度。
  const darken = getContrastRatio(text, mix(base, '#000000', .30)) >= 4.5
  const pole = base === '#000000' ? '#ffffff' : white || darken ? '#000000' : '#ffffff'
  const end = mix(base, pole, .30)
  const rim = light ? mix(companion, '#747585', .35) : mix(companion, '#ffffff', .25)
  const prism = style === 'prism'
  const tide = style === 'tide'
  const image = prism
    ? `linear-gradient(125deg, transparent 52%, ${rim}24 52.2%, transparent 66%), linear-gradient(125deg, ${color}20, transparent 48%)`
    : tide
      ? `radial-gradient(ellipse at 98% 130%, transparent 36%, ${rim}35 39%, transparent 45%, ${color}22 53%, transparent 62%), linear-gradient(20deg, transparent, ${color}19)`
      : `linear-gradient(0deg, ${rim}32, ${color}19 10%, transparent 34%), linear-gradient(90deg, ${color}10, transparent)`
  const radius = prism ? '5px' : tide ? '18px' : '9px'
  const border = mix(surface, ink, .40)
  return {
    ...createDefaultThemeDraft(), family: recipe.family, mode,
    overrides: {
      primitive: {
        color: { brand: { 500: base, 600: ink, 700: base, soft: tint }, accent: { blue: rim, pink: ink },
          neutral: { page, surface, raised, muted: mix(surface, raised, .5), border, text: light ? '#202832' : '#f5f5f7', mutedText: light ? '#465363' : '#c5c7cf' } },
        radius: { lg: radius, control: radius, card: radius }
      },
      semantic: {
        page: { image }, surface: { image },
        action: { primary: { default: base, hover: mix(base, pole, .12), active: mix(base, pole, .22), text },
          selected: { background: tint, text: ink, image: 'none' }, secondary: { background: raised, text: ink } },
        text: { link: ink, inverse: text }, focus: { ringColor: focus, halo: `0 0 ${tide ? 14 : 5}px ${focus}55` },
        code: { background: page, text: ink }
      },
      components: { button: { ...(light && getContrastRatio(base, surface) < 3 && { primaryShadow: `inset 0 0 0 1px ${focus}` }), primaryImage: `linear-gradient(${prism ? 125 : tide ? 30 : 0}deg, transparent, ${end})` },
        tag: { neutralText: light ? '#47525d' : '#d3d4d9', neutralBackground: light ? '#eff1f3' : '#303238' } },
      docs: { gridColor: border }
    }
  }
}
