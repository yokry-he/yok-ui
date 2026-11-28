import { mergeThemeDefinition } from '../composition'
import type { YokThemeDefinition, YokThemeFamilyId } from '../types'

const palettes = [
  { family: 'glacier', label: '星棱', en: 'Star Prism', page: '#11131f', surface: '#202334', raised: '#2d3149',
    muted: '#282c40', border: '#555a78', accent: '#5558ab', tint: '#383c65', ink: '#d9daff',
    glass: { end: '#7358b4', rim: '#76d3ed', focus: '#bec3ff', onPrimary: '#ffffff', hover: '#645eb0' } },
  { family: 'lagoon', label: '潮汐玻璃', en: 'Tidal Glass', page: '#091820', surface: '#142b33', raised: '#1e3943',
    muted: '#20343d', border: '#41616e', accent: '#63ccb8', tint: '#204642', ink: '#c0f9ed',
    glass: { end: '#86bafd', rim: '#7cd4ff', focus: '#9af3de', onPrimary: '#10242b', hover: '#93e1d3' } },
  { family: 'guava', label: '绯霞', en: 'Rose Dusk', page: '#1b121e', surface: '#30202e', raised: '#422d40',
    muted: '#382c37', border: '#685064', accent: '#f49aa6', tint: '#553044', ink: '#ffd7e2',
    glass: { end: '#ecb581', rim: '#c89bfb', focus: '#ffb6c9', onPrimary: '#321e29', hover: '#ffc0b4' } },
  { family: 'pearl', label: '曜石紫', en: 'Obsidian Violet', page: '#0a0a0d', surface: '#19191d', raised: '#23222a',
    muted: '#212127', border: '#37343f', accent: '#7431cc', tint: '#352346', ink: '#d9bdff' },
  { family: 'sea-salt', label: '深潮', en: 'Deep Tide', page: '#09171c', surface: '#11232a', raised: '#1b333b',
    muted: '#203039', border: '#37525c', accent: '#76dfc6', tint: '#183e39', ink: '#a0edda' },
  { family: 'silver', label: '石墨银', en: 'Graphite', page: '#121416', surface: '#1d2023', raised: '#2b3035',
    muted: '#292c30', border: '#464b53', accent: '#c4d0e3', tint: '#343e4b', ink: '#e3ebf7' },
  { family: 'sand', label: '铜烬', en: 'Copper Ember', page: '#191412', surface: '#271f1b', raised: '#352a24',
    muted: '#302a27', border: '#534238', accent: '#f2b783', tint: '#483223', ink: '#ffd4ad' },
  { family: 'iris', label: '黑莓', en: 'Blackberry', page: '#19121e', surface: '#271d2e', raised: '#37273e',
    muted: '#302a34', border: '#51405b', accent: '#e6a6d6', tint: '#472d44', ink: '#f5cbea' },
  { family: 'citrus', label: '夜萤', en: 'Firefly', page: '#151910', surface: '#21261a', raised: '#303725',
    muted: '#2b3026', border: '#46503b', accent: '#d2e975', tint: '#374226', ink: '#e0f5a6' }
] as const

export type DarkSkinId = 'aurora' | typeof palettes[number]['family']
export const darkSkinOptions = Object.freeze([
  { family: 'aurora' as const, label: '极光', en: 'Aurora' },
  ...palettes.map(({ family, label, en }) => ({ family, label, en }))
].map(option => Object.freeze(option)))

export function styleDarkSkin(family: YokThemeFamilyId, base: YokThemeDefinition) {
  const p = palettes.find(item => item.family === family)
  if (!p) return base
  const obsidian = family === 'pearl'
  const glass = 'glass' in p ? p.glass : undefined
  const onPrimary = glass?.onPrimary ?? (obsidian ? '#ffffff' : '#181b20')
  // 底层实色承担读写对比度，局部光带和焦点光晕只在渐变皮肤中叠加。
  const surfaceImage = glass
    ? `linear-gradient(135deg, color-mix(in srgb, ${glass.rim} 11%, transparent), transparent 45%, color-mix(in srgb, ${glass.end} 12%, transparent))`
    : 'none'
  return mergeThemeDefinition(base, {
    primitive: {
      color: {
        brand: { 500: p.accent, 600: p.ink, 700: p.accent, soft: p.tint },
        accent: { blue: obsidian ? '#48d7ec' : p.accent, pink: p.ink },
        neutral: { page: p.page, surface: p.surface, raised: p.raised, muted: p.muted, border: p.border,
          text: '#f0f0f1', mutedText: '#bec0c4' }
      },
      shadow: { raised: '0 3px 12px rgb(0 0 0 / 22%)', overlay: '0 16px 48px rgb(0 0 0 / 44%)' }
    },
    semantic: {
      page: { image: glass ? `radial-gradient(ellipse at 110% 45%, transparent 36%, color-mix(in srgb, ${glass.rim} 13%, transparent) 42%, color-mix(in srgb, ${glass.end} 10%, transparent) 45%, transparent 53%), radial-gradient(ellipse at 96% 5%, color-mix(in srgb, ${glass.rim} 18%, transparent), transparent 42%), radial-gradient(ellipse at 10% 90%, color-mix(in srgb, ${glass.end} 15%, transparent), transparent 50%)` : 'none' },
      surface: { image: surfaceImage },
      action: {
        primary: { text: onPrimary, hover: glass?.hover ?? (obsidian ? '#843ddb' : p.ink), active: `color-mix(in srgb, ${p.accent} 88%, black)` },
        selected: { text: p.ink, background: p.tint, image: surfaceImage },
        secondary: { text: '#f0f0f1', background: p.raised }
      },
      text: { inverse: onPrimary, link: p.ink },
      focus: { ringColor: glass?.focus ?? (obsidian ? '#b395fa' : p.accent),
        halo: glass ? `0 0 14px color-mix(in srgb, ${glass.focus} 35%, transparent)` : 'none' },
      code: { background: p.page, text: p.ink }
    },
    components: { button: { primaryImage: glass ? `linear-gradient(125deg, transparent 12%, ${glass.end})` : 'none' }, tag: { neutralText: '#d1d3d6', neutralBackground: '#303338' } },
    docs: { gridColor: p.border }
  })
}
