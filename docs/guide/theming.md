# 主题配置 Theming

Yok UI 使用 CSS variables 作为主题基础，并提供 TypeScript token 方便后续生成设计资源。

## 内置主题 Built-in themes

<div class="token-grid">
  <section class="token-swatch">
    <span style="background:#36c6a3"></span>
    <strong>yok-light</strong>
    <small>清爽可爱的默认主题</small>
  </section>
  <section class="token-swatch">
    <span style="background:#2aa7b8"></span>
    <strong>yok-clean</strong>
    <small>更克制的后台预览主题</small>
  </section>
  <section class="token-swatch">
    <span style="background:#9f345f"></span>
    <strong>yok-candy</strong>
    <small>柔和糖果粉，但保持 AA 对比度</small>
  </section>
  <section class="token-swatch">
    <span style="background:#0f766e"></span>
    <strong>更多内置主题</strong>
    <small>Mint、Ocean、Sakura、Lavender、Sunrise、Forest、Ink、Peach、Slate</small>
  </section>
  <section class="token-swatch">
    <span style="background:#ff8fb3"></span>
    <strong>accent pink</strong>
    <small>用于轻量强调</small>
  </section>
  <section class="token-swatch">
    <span style="background:#ffd76d"></span>
    <strong>accent yellow</strong>
    <small>用于柔和提示</small>
  </section>
</div>

## 主题提供器 Theme provider

```vue
<YThemeProvider theme="yok-candy" density="comfortable">
  <YButton variant="primary">Create</YButton>
</YThemeProvider>
```

## 在线示例 Live example

<LiveExampleRunner preset="themeProvider" />

## 主题元数据 Theme metadata

`@yok-ui/themes` 导出 `builtinThemes`，用于文档、主题切换器和设计工具共享同一份主题列表。当前内置 12 套主题，Live Example 会把主题和预览状态写入分享链接，方便团队复现同一份示例阅读环境。

```ts
import { builtinThemes, yokCandy, createThemeVars } from '@yok-ui/themes'

const themes = builtinThemes.map((theme) => theme.label)
const candyVars = createThemeVars(yokCandy)
```

## 主题实验室流程 Theme Lab workflow

[Theme Lab](/resources/theme-lab) 用同一套 token 生成逻辑服务可视化编辑、CSS 导出和对比度审计。它会把 primary、surface、text、radius、density 推导成完整的 `color`、`radius`、`space`、`shadow`、`motion`、`zIndex` 分组，并通过 `auditContrastPairs` 检查正文、弱化文字、品牌色和按钮文字的关键对比度。

主题上线前建议至少完成三步：

1. 在 Theme Lab 中调整 token，并确认 Contrast audit 全部通过。
2. 复制生成的 CSS 到应用入口或局部主题容器。
3. 在 Product、Admin、Brand 三种预览模式下确认密度、圆角和品牌感没有破坏可读性。

## 令牌分组 Token groups

| Group | Purpose |
| --- | --- |
| `color` | primary、surface、text、border、status |
| `radius` | 控件、面板和展示块圆角 |
| `space` | 4px 基础间距节奏 |
| `shadow` | 柔和层级 |
| `motion` | 短、轻、稳定的动效 |

## CSS 变量命名 CSS variable naming

Yok UI 运行时使用 `--yok-*` CSS variables。组件内部只读取变量，不写死颜色和空间值。

```css
:root {
  --yok-color-primary: #147a65;
  --yok-radius-md: 12px;
  --yok-space-4: 16px;
}
```

完整 token 列表见 [Token Reference](/guide/token-reference)。

## 使用 V2 主题家族

通过 `YConfigProvider` 的 `themeFamily`、`themeMode`、`themeDensity`、`themeFont`、`themeMotion` 和 `themeOverrides` 配置局部外观。跟随系统由全局偏好解析。参见 [工作台与迁移指南](/guide/theme-migration-v2)。

## 基础组件浅色皮肤

使用 `YConfigProvider` 的 `theme-family` 和 `theme-mode="light"` 切换皮肤。可以从 `@yok-ui/themes` 导入 `lightSkinIds` 枚举十二套标识，通过 `getThemeFamily(id).label` 获取中文名称。已有家族和兼容主题继续可用。

```vue
<YConfigProvider theme-family="sea-salt" theme-mode="light">
  <YButton variant="primary">保存更改</YButton>
  <YTag tone="brand">已加入</YTag>
  <YTag tone="neutral">待确认</YTag>
</YConfigProvider>
```

`sea-salt`、`pearl`、`citrus` 分别对应海盐青、浅珠光、香柚黄。品牌标签和已选选项共享 `semantic.action.selected.text` 与 `background`。中性标签使用 `components.tag.neutralText` 与 `neutralBackground`。进入[基础组件皮肤](/blocks/foundation-skins)可切换预览，点击成员角色可编辑权限。

### 暗色皮肤

在基础组件样板选择「暗色」，或在全站外观设置中选择「深色」，即可切换这些风格。使用原有家族标识搭配 `theme-mode="dark"`，已有主题偏好会自动使用对应的暗色配色。

| 皮肤 | 家族标识 | 配色 |
| --- | --- | --- |
| 极光 | `aurora` | 深蓝灰与冰青 |
| 星棱 | `glacier` | 深靛底、蓝紫渐变、冰蓝折光 |
| 潮汐玻璃 | `lagoon` | 深海底、薄荷青到海蓝的渐变 |
| 绯霞 | `guava` | 暗梅底、珊瑚粉到杏金的渐变 |
| 曜石紫 | `pearl` | 近黑底、炭灰面板、紫底白字主按钮和青蓝点缀 |
| 深潮 | `sea-salt` | 深海蓝与薄荷青 |
| 石墨银 | `silver` | 炭灰与冷银 |
| 铜烬 | `sand` | 暖褐与浅铜 |
| 黑莓 | `iris` | 暗梅紫与莓粉 |
| 夜萤 | `citrus` | 墨橄榄与萤黄绿 |

`darkSkinOptions` 提供以上预设的中文名、英文名和家族标识。样板分别记住当前页面的浅色与暗色选择，切换模式时可继续编辑同一份表单。

### 从一个主色生成三款暗色渐变

打开[基础皮肤预览](/blocks/foundation-skins)，选择「暗色 → 自定义渐变」，用取色器选择主色或输入十六进制色值。三张风格卡同时更新，点击任一张即可在表单、成员表格和权限弹层中试用。星棱使用斜切光面，潮汐玻璃使用环形波纹，绯霞使用水平暮光。「导出当前主题」可下载所选方案的 JSON，供主题工作室导入。

在应用中也可以直接生成主题草稿，将其 `family`、`mode`、`overrides` 分别传给 YConfigProvider 的对应主题属性。主色支持 #RGB 和 #RRGGBB。深色主色会在必要时提亮，按钮文字依据实际底色选择黑色或白色。

```ts
import { createGradientTheme } from '@yok-ui/themes'

const theme = createGradientTheme('#54C7AA', 'tide') // prism、tide、dusk
```

### 浅色渐变与命名保存

在基础皮肤预览中选择「浅色 → 自定义渐变」。同一主色可生成折光白、水雾和晨笺，分别使用斜面折光、环形水纹和暖纸染边。代码中可调用 `createGradientTheme('#54C7AA', 'tide', 'light')`。

浅色和暗色配方都可输入主题名称后点击「保存主题」。打开全局「外观设置 → 我的主题」即可应用到整站。主题保存在当前浏览器的本站存储中，刷新后会恢复上次使用的方案。名称不能重复；恢复默认外观会保留收藏的主题。跨浏览器复用可以导出主题 JSON。

首次使用时，可以直接在「外观设置 → 我的主题」点击「创建主题」，填写名称并选择主色和风格，保存后点击主题名称即可应用。

在「外观设置 → 我的主题」中点击主题旁的「编辑」，可以调整主色、渐变风格或名称。点击「保存修改」后，正在使用的主题立即更新，取消则放弃本次修改。删除需要再次确认；删除当前主题会切换到同一家族、同一明暗模式的内置配色，编辑或删除其他主题不会改变当前选择。

创建或编辑「我的主题」时，实时预览与基础皮肤演示共用同一套项目设置和成员表。可以填写项目名称、切换可见范围，或点击成员角色打开权限弹层。调整主色或风格会保留本次预览中的输入。「保存并应用」会同时保存配方并切换全站外观；取消编辑会放弃本次主题调整。

外观设置顶部按「内置主题」和「我的主题」分栏，打开时会定位到当前使用的主题。内置页的「经典主题」收录旧版预设，随当前模式筛选。我的主题默认展示全部收藏，达到六套时可以按浅色或深色筛选。编辑期间切换页签会保留主题草稿和预览表单。字体、语言、密度和动效在两页共用。

### 基础控件的尺寸与状态

标准尺寸的按钮、文本输入和选择器从 `semantic.control.minHeight` 读取高度，从 `semantic.control.radius` 读取圆角。字段标签、提示和错误信息应与输入关联；必填星号与错误提示使用危险色。键盘在表格行内移动时突出当前行；选择行使用选中背景。语义状态标签使用点标和文本。窄屏弹窗的长内容在正文区域滚动。

可在[资源列表与编辑](/blocks/resource-editor)打开旧版快照，与下方新版的搜索、状态标签和编辑流程对照。
