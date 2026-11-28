export type YokFontPresetName = 'system' | 'humanist' | 'rounded' | 'serif' | 'mono'

export interface YokFontPreset {
  name: YokFontPresetName
  label: string
  labelEn: string
  family: string
  description: string
}

export type YokFontInput = YokFontPresetName | string

export const builtinYokFonts: Readonly<Record<YokFontPresetName, YokFontPreset>> = Object.freeze({
  system: {
    name: 'system',
    label: '系统字体',
    labelEn: 'System',
    family: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    description: '平衡清晰的系统界面字体栈，适合多数产品界面。'
  },
  humanist: {
    name: 'humanist',
    label: '人文字体',
    labelEn: 'Humanist',
    family: '"Avenir Next", Avenir, "Segoe UI", ui-sans-serif, system-ui, sans-serif',
    description: '字形友好自然，适合强调亲和力的产品文案。'
  },
  rounded: {
    name: 'rounded',
    label: '圆润字体',
    labelEn: 'Rounded',
    family: 'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", system-ui, sans-serif',
    description: '柔和圆润的字形，适合清爽可爱的轻量界面。'
  },
  serif: {
    name: 'serif',
    label: '衬线字体',
    labelEn: 'Serif',
    family: 'ui-serif, Georgia, Cambria, "Times New Roman", serif',
    description: '具有编辑感的衬线字体栈，适合长文和品牌内容。'
  },
  mono: {
    name: 'mono',
    label: '等宽字体',
    labelEn: 'Mono',
    family: 'ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace',
    description: '稳定对齐的等宽字体栈，适合技术工具和代码界面。'
  }
})

export function isYokFontPreset(value: string): value is YokFontPresetName {
  return Object.prototype.hasOwnProperty.call(builtinYokFonts, value)
}

export function resolveYokFontFamily(font: YokFontInput = 'system') {
  const normalizedFont = font.trim()

  if (!normalizedFont) {
    return builtinYokFonts.system.family
  }

  return isYokFontPreset(normalizedFont)
    ? builtinYokFonts[normalizedFont].family
    : normalizedFont
}
