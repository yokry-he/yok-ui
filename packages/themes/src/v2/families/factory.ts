import type {
  YokThemeDefinition,
  YokThemeMode
} from '../types'

export interface FamilyPalette {
  primary: string
  primaryHover: string
  primaryActive: string
  primaryText: string
  accent: string
  page: string
  surface: string
  raised: string
  mutedSurface: string
  text: string
  mutedText: string
  border: string
  code: string
  codeText: string
  focus: string
  success: string
  warning: string
  danger: string
  info: string
}

export interface FamilyPersonality {
  radiusControl: string
  radiusCard: string
  shadowRaised: string
  fontFamily: string
  fontSize: {
    caption: string
    body: string
    title: string
    display: string
  }
  lineHeight: {
    compact: number
    body: number
    reading: number
  }
  controlInline: string
  pageSection: string
  controlHeight: string
}

export interface FamilyModePalettes {
  light: FamilyPalette
  dark: FamilyPalette
  'high-contrast': FamilyPalette
}

export function createFamilyModes(
  palettes: FamilyModePalettes,
  personality: FamilyPersonality
): Record<YokThemeMode, YokThemeDefinition> {
  return {
    light: createDefinition(palettes.light, personality, 'light'),
    dark: createDefinition(palettes.dark, personality, 'dark'),
    'high-contrast': createDefinition(palettes['high-contrast'], personality, 'high-contrast')
  }
}

function createDefinition(
  palette: FamilyPalette,
  personality: FamilyPersonality,
  mode: YokThemeMode
): YokThemeDefinition {
  const highContrast = mode === 'high-contrast'

  return {
    primitive: {
      color: {
        brand: {
          500: palette.primary,
          600: palette.primaryHover,
          700: palette.primaryActive,
          soft: palette.mutedSurface
        },
        accent: {
          pink: palette.primary,
          blue: palette.accent,
          yellow: palette.warning
        },
        neutral: {
          page: palette.page,
          surface: palette.surface,
          raised: palette.raised,
          muted: palette.mutedSurface,
          text: palette.text,
          mutedText: palette.mutedText,
          border: palette.border
        },
        status: {
          success: palette.success,
          warning: palette.warning,
          danger: palette.danger,
          info: palette.info
        }
      },
      typography: {
        fontFamily: personality.fontFamily,
        fontSize: personality.fontSize,
        lineHeight: personality.lineHeight,
        fontWeight: { regular: 400, medium: 500, strong: 650 }
      },
      spacing: {
        1: '4px',
        2: '8px',
        3: '12px',
        4: '16px',
        5: '20px',
        6: '24px',
        controlInline: personality.controlInline,
        pageSection: personality.pageSection,
        unit: '4px'
      },
      size: { controlHeight: personality.controlHeight, icon: '20px', touchTarget: '44px' },
      radius: {
        xs: '4px',
        sm: personality.radiusControl,
        md: personality.radiusCard,
        lg: personality.radiusCard,
        xl: personality.radiusCard,
        control: personality.radiusControl,
        card: personality.radiusCard,
        round: '999px'
      },
      shadow: {
        raised: personality.shadowRaised,
        overlay: highContrast ? '0 0 0 2px currentColor' : personality.shadowRaised
      },
      border: { width: highContrast ? '2px' : '1px' },
      motion: {
        duration: {
          fast: '120ms', normal: '180ms', slow: '280ms', feedback: '180ms', brand: '280ms'
        },
        transition: { fast: '120ms ease', normal: '180ms ease' },
        distance: { feedback: '4px', brand: '8px' },
        easing: { standard: 'cubic-bezier(.2,0,0,1)', expressive: 'cubic-bezier(.2,.8,.2,1)' }
      },
      zIndex: {
        tooltip: 900,
        floating: 1000,
        dropdown: 1000,
        sticky: 1100,
        drawer: 1900,
        modal: 2000,
        toast: 3000
      }
    },
    semantic: {
      page: { image: 'none', background: { ref: 'primitive.color.neutral.page' }, sectionGap: { ref: 'primitive.spacing.pageSection' } },
      surface: {
        image: 'none',
        default: { ref: 'primitive.color.neutral.surface' },
        raised: { ref: 'primitive.color.neutral.raised' },
        muted: { ref: 'primitive.color.neutral.muted' }
      },
      text: {
        primary: { ref: 'primitive.color.neutral.text' },
        muted: { ref: 'primitive.color.neutral.mutedText' },
        inverse: palette.primaryText,
        link: { ref: 'primitive.color.brand.600' }
      },
      action: {
        selected: { image: 'none', background: { ref: 'primitive.color.brand.soft' }, text: { ref: 'semantic.text.primary' } },
        secondary: { background: { ref: 'primitive.color.brand.soft' }, text: { ref: 'semantic.text.primary' } },
        primary: {
          default: { ref: 'primitive.color.brand.500' },
          hover: { ref: 'primitive.color.brand.600' },
          active: { ref: 'primitive.color.brand.700' },
          text: palette.primaryText
        }
      },
      status: {
        success: { ref: 'primitive.color.status.success' },
        warning: { ref: 'primitive.color.status.warning' },
        danger: { ref: 'primitive.color.status.danger' },
        info: { ref: 'primitive.color.status.info' }
      },
      border: { default: { ref: 'primitive.color.neutral.border' }, width: { ref: 'primitive.border.width' } },
      focus: { halo: 'none', ringColor: palette.focus, ringWidth: highContrast ? '3px' : '2px', ringOffset: '2px' },
      code: { background: palette.code, text: palette.codeText },
      control: {
        minHeight: { ref: 'primitive.size.controlHeight' },
        inlinePadding: { ref: 'primitive.spacing.controlInline' },
        radius: { ref: 'primitive.radius.control' }
      }
    },
    components: {
      button: { primaryShadow: { ref: 'primitive.shadow.raised' }, primaryImage: 'none' },
      tag: { neutralText: { ref: 'semantic.text.primary' }, neutralBackground: { ref: 'semantic.surface.muted' } },
      tooltip: { background: { ref: 'semantic.text.primary' }, text: { ref: 'semantic.surface.default' } }
    },
    docs: {
      contentMaxWidth: '1240px',
      sidebarWidth: '320px',
      tocWidth: '240px',
      gridColor: palette.border
    }
  }
}
