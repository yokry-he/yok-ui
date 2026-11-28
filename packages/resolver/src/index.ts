export type YokUiPackageName =
  | '@yok-ui/core'
  | '@yok-ui/product'
  | '@yok-ui/admin'
  | '@yok-ui/brand'

export type YokUiComponentImport = `${YokUiPackageName}/${string}`

export interface YokUiResolverOptions {
  importStyle?: boolean | 'css' | 'component' | 'package'
  packages?: YokUiPackageName[]
  exclude?: string[]
}

export interface YokUiResolverResult {
  name: string
  from: YokUiComponentImport
  sideEffects?: string | string[]
}

export type YokUiComponentResolver = (name: string) => YokUiResolverResult | undefined

export const yokUiPackageStyles = {
  '@yok-ui/core': '@yok-ui/core/style.css',
  '@yok-ui/product': '@yok-ui/product/style.css',
  '@yok-ui/admin': '@yok-ui/admin/style.css',
  '@yok-ui/brand': '@yok-ui/brand/style.css'
} satisfies Record<YokUiPackageName, string>

export const yokUiComponentPackages = {
  YAffix: '@yok-ui/core',
  YAlert: '@yok-ui/core',
  YAnchor: '@yok-ui/core',
  YAutocomplete: '@yok-ui/core',
  YAvatar: '@yok-ui/core',
  YAvatarGroup: '@yok-ui/core',
  YBacktop: '@yok-ui/core',
  YBadge: '@yok-ui/core',
  YBreadcrumb: '@yok-ui/core',
  YButton: '@yok-ui/core',
  YButtonGroup: '@yok-ui/core',
  YCalendar: '@yok-ui/core',
  YCarousel: '@yok-ui/core',
  YCascader: '@yok-ui/core',
  YCascaderPanel: '@yok-ui/core',
  YCard: '@yok-ui/core',
  YCheckTag: '@yok-ui/core',
  YCheckbox: '@yok-ui/core',
  YCheckboxGroup: '@yok-ui/core',
  YCollapse: '@yok-ui/core',
  YColorPicker: '@yok-ui/core',
  YColorPickerPanel: '@yok-ui/core',
  YCol: '@yok-ui/core',
  YConfigProvider: '@yok-ui/core',
  YDatePicker: '@yok-ui/core',
  YDatePickerPanel: '@yok-ui/core',
  YDateRangePicker: '@yok-ui/core',
  YDateTimePicker: '@yok-ui/core',
  YDescriptions: '@yok-ui/core',
  YDivider: '@yok-ui/core',
  YDrawer: '@yok-ui/core',
  YDropdown: '@yok-ui/core',
  YEmpty: '@yok-ui/core',
  YFlex: '@yok-ui/core',
  YFloatButton: '@yok-ui/core',
  YFloatButtonGroup: '@yok-ui/core',
  YForm: '@yok-ui/core',
  YFormItem: '@yok-ui/core',
  YFormSummary: '@yok-ui/core',
  YIcon: '@yok-ui/core',
  YIconButton: '@yok-ui/core',
  YImage: '@yok-ui/core',
  YInput: '@yok-ui/core',
  YInputOtp: '@yok-ui/core',
  YInputTag: '@yok-ui/core',
  YInputNumber: '@yok-ui/core',
  YLayout: '@yok-ui/core',
  YHeader: '@yok-ui/core',
  YAside: '@yok-ui/core',
  YMain: '@yok-ui/core',
  YFooter: '@yok-ui/core',
  YLink: '@yok-ui/core',
  YLoading: '@yok-ui/core',
  YList: '@yok-ui/core',
  YMenu: '@yok-ui/core',
  YMention: '@yok-ui/core',
  YMessage: '@yok-ui/core',
  YMessageBox: '@yok-ui/core',
  YModal: '@yok-ui/core',
  YNotification: '@yok-ui/core',
  YPagination: '@yok-ui/core',
  YPopconfirm: '@yok-ui/core',
  YPopover: '@yok-ui/core',
  YProgress: '@yok-ui/core',
  YQRCode: '@yok-ui/core',
  YRadioGroup: '@yok-ui/core',
  YRate: '@yok-ui/core',
  YResult: '@yok-ui/core',
  YRow: '@yok-ui/core',
  YScrollbar: '@yok-ui/core',
  YSegmented: '@yok-ui/core',
  YSelect: '@yok-ui/core',
  YSkeleton: '@yok-ui/core',
  YSpace: '@yok-ui/core',
  YSplitter: '@yok-ui/core',
  YSlider: '@yok-ui/core',
  YCountdown: '@yok-ui/core',
  YStatistic: '@yok-ui/core',
  YSteps: '@yok-ui/core',
  YSwitch: '@yok-ui/core',
  YTable: '@yok-ui/core',
  YVirtualTable: '@yok-ui/core',
  YTabs: '@yok-ui/core',
  YTag: '@yok-ui/core',
  YTextarea: '@yok-ui/core',
  YText: '@yok-ui/core',
  YThemeProvider: '@yok-ui/core',
  YTimeline: '@yok-ui/core',
  YTour: '@yok-ui/core',
  YTimePicker: '@yok-ui/core',
  YTimeSelect: '@yok-ui/core',
  YTooltip: '@yok-ui/core',
  YTransfer: '@yok-ui/core',
  YTree: '@yok-ui/core',
  YVirtualTree: '@yok-ui/core',
  YTreeSelect: '@yok-ui/core',
  YUpload: '@yok-ui/core',
  YVirtualList: '@yok-ui/core',
  YVirtualizedSelect: '@yok-ui/core',
  YWatermark: '@yok-ui/core',

  YCodeBlock: '@yok-ui/product',
  YCommandPalette: '@yok-ui/product',
  YCopyButton: '@yok-ui/product',
  YThemeSwitcher: '@yok-ui/product',

  YApprovalCommentBox: '@yok-ui/admin',
  YBulkActionBar: '@yok-ui/admin',
  YBulkActionMenu: '@yok-ui/admin',
  YCrudLayout: '@yok-ui/admin',
  YDataTable: '@yok-ui/admin',
  YDataView: '@yok-ui/admin',
  YDataToolbar: '@yok-ui/admin',
  YFieldArray: '@yok-ui/admin',
  YFilterTabs: '@yok-ui/admin',
  YMetricCard: '@yok-ui/admin',
  YPageHeader: '@yok-ui/admin',
  YReviewWorkflow: '@yok-ui/admin',
  YResourcePage: '@yok-ui/admin',
  YSchemaForm: '@yok-ui/admin',
  YSavedViewManager: '@yok-ui/admin',
  YSavedViews: '@yok-ui/admin',
  YSearchForm: '@yok-ui/admin',
  YSearchPanel: '@yok-ui/admin',
  YStatusTimeline: '@yok-ui/admin',

  YBrandHero: '@yok-ui/brand',
  YFeatureGrid: '@yok-ui/brand',
  YLogoCloud: '@yok-ui/brand',
  YProfileCard: '@yok-ui/brand'
} satisfies Record<string, YokUiPackageName>

export type YokUiComponentName = keyof typeof yokUiComponentPackages

const componentSubpathOverrides: Partial<Record<YokUiComponentName, string>> = {
  YAside: 'layout',
  YAvatarGroup: 'avatar',
  YBadge: 'tag',
  YButtonGroup: 'button',
  YCascaderPanel: 'cascader',
  YCheckTag: 'tag',
  YCheckboxGroup: 'checkbox',
  YCol: 'grid',
  YColorPickerPanel: 'color-picker',
  YCountdown: 'statistic',
  YDatePickerPanel: 'date-picker',
  YDateRangePicker: 'date-picker',
  YFloatButtonGroup: 'float-button',
  YFooter: 'layout',
  YHeader: 'layout',
  YIconButton: 'button',
  YMain: 'layout',
  YRadioGroup: 'radio',
  YRow: 'grid',
  YSavedViewManager: 'saved-views',
  YVirtualTable: 'table',
  YVirtualTree: 'tree'
}

function componentNameToSubpath(name: YokUiComponentName) {
  return name
    .slice(1)
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
}

export const yokUiComponentSubpaths = Object.fromEntries(
  (Object.keys(yokUiComponentPackages) as YokUiComponentName[]).map((name) => [
    name,
    componentSubpathOverrides[name] ?? componentNameToSubpath(name)
  ])
) as Record<YokUiComponentName, string>

export const yokUiComponentStyleDependencies: Partial<
  Record<YokUiComponentName, YokUiComponentName[]>
> = {
  YCopyButton: ['YButton'],
  YBrandHero: ['YButton', 'YTag'],
  YProfileCard: ['YTag'],
  YApprovalCommentBox: ['YButton', 'YTag', 'YTextarea'],
  YDataTable: ['YTable', 'YPagination'],
  YDataToolbar: ['YBadge'],
  YFieldArray: ['YButton'],
  YMetricCard: ['YTag'],
  YPageHeader: ['YTag'],
  YResourcePage: ['YDrawer'],
  YReviewWorkflow: ['YButton', 'YTag'],
  YSavedViewManager: ['YBadge', 'YButton', 'YCheckbox', 'YInput', 'YTextarea'],
  YSavedViews: ['YBadge'],
  YSchemaForm: [
    'YButton',
    'YForm',
    'YFormItem',
    'YFormSummary',
    'YInput',
    'YSelect',
    'YSwitch',
    'YTextarea'
  ],
  YSearchForm: ['YButton', 'YDatePicker', 'YDateRangePicker', 'YInput', 'YSelect'],
  YSearchPanel: ['YButton', 'YInput', 'YSelect'],
  YStatusTimeline: ['YTag']
}

export const yokUiComponentStyles = Object.fromEntries(
  (Object.keys(yokUiComponentPackages) as YokUiComponentName[]).map((name) => {
    const packageName = yokUiComponentPackages[name]
    const componentStyle = `${packageName}/${yokUiComponentSubpaths[name]}/style.css`
    const dependencyStyles = (yokUiComponentStyleDependencies[name] ?? []).map(
      (dependencyName) => `@yok-ui/core/${yokUiComponentSubpaths[dependencyName]}/style.css`
    )

    return [
      name,
      Array.from(new Set([
        '@yok-ui/core/styles/base.css',
        ...dependencyStyles,
        componentStyle
      ]))
    ]
  })
) as Record<YokUiComponentName, string[]>

function isYokUiComponentName(name: string): name is YokUiComponentName {
  return Object.prototype.hasOwnProperty.call(yokUiComponentPackages, name)
}

export function YokUiResolver(options: YokUiResolverOptions = {}): YokUiComponentResolver {
  const enabledPackages = new Set<YokUiPackageName>(
    options.packages ?? ['@yok-ui/core', '@yok-ui/product', '@yok-ui/admin', '@yok-ui/brand']
  )
  const excludedComponents = new Set(options.exclude ?? [])

  return (name) => {
    if (excludedComponents.has(name)) {
      return undefined
    }

    if (!isYokUiComponentName(name)) {
      return undefined
    }

    const packageName = yokUiComponentPackages[name]

    if (!enabledPackages.has(packageName)) {
      return undefined
    }

    const usePackageStyle = options.importStyle === 'package'
    const sideEffects = usePackageStyle
      ? yokUiPackageStyles[packageName]
      : yokUiComponentStyles[name]

    return {
      name,
      from: `${packageName}/${yokUiComponentSubpaths[name]}`,
      ...(options.importStyle === false ? {} : { sideEffects })
    }
  }
}

export default YokUiResolver
