# @yok-ui/themes

Yok UI 的主题编译、审计与兼容工具包。V2 提供 4 个主题家族、亮色/暗色/高对比 3 种模式、3 档密度、字体和动效组合；原有 12 套 CSS 主题在兼容期继续可用。

## 安装

```bash
pnpm add @yok-ui/themes
```

## 加载主题

应用只需要一种主题时，建议仅加载对应的 CSS，以减少最终产物体积：

```ts
import '@yok-ui/themes/yok-light.css'
```

需要在运行时切换全部内置主题时，可以一次加载完整主题集合：

```ts
import '@yok-ui/themes/all.css'
```

然后在根节点设置主题名称：

```ts
document.documentElement.dataset.yokTheme = 'yok-mint'
```

## V2 主题家族（推荐）

| 家族 | 适用场景 | 视觉人格 |
| --- | --- | --- |
| 青岚 Verdant | 表单、文档、生产力产品 | 低饱和青绿、暖色表面、克制圆角 |
| 纸墨 Editorial | 长文、知识库、内容产品 | 阅读节奏、低装饰、纸张层级 |
| 极光 Aurora | 开发者工具、数据工作台 | 蓝青信号、清晰代码表面 |
| 糖果实验室 Candy Lab | 品牌页、轻量消费产品 | 圆润控件、莓果主色、柔和表达 |

```ts
import {
  auditCompiledTheme,
  compileThemeDraft,
  createDefaultThemeDraft,
  getThemeFamily
} from '@yok-ui/themes'

const draft = {
  ...createDefaultThemeDraft(),
  family: 'aurora',
  mode: 'dark',
  density: 'compact',
  motion: 'subtle'
} as const

const compiled = compileThemeDraft(draft, getThemeFamily(draft.family))
const issues = auditCompiledTheme(compiled, {
  evidence: { statusNonColorCues: ['icon', 'text'] }
})
```

编译顺序固定为：家族模式 → 密度 → 字体 → 动效 → 用户覆盖。用户覆盖最后生效；密度不会缩放字号；`motion: 'none'` 会关闭非必要动效。

`statusNonColorCues` 是组件实现证据，不是主题颜色配置。只有组件确实同时提供图标、可读文案或形状差异时才应登记；未提供证据时，审计会给出改进建议。

源码契约使用 V3 双轨策略：V2 编译变量、legacy aliases 与人工确认的 explicit 名称按变量名放行；原始颜色按类型、值、相对文件和行列精确登记。自定义属性声明值中的原始颜色也受管控，`var()` fallback 继承外层属性语义。更新颜色基线不会自动放行未知 CSS 变量。

## V1 兼容主题

| 主题名称 | 标识 | 色彩模式 |
| --- | --- | --- |
| 清爽 Light | `yok-light` | 浅色 |
| 纯净 Clean | `yok-clean` | 浅色 |
| 糖果 Candy | `yok-candy` | 浅色 |
| 薄荷 Mint | `yok-mint` | 浅色 |
| 海洋 Ocean | `yok-ocean` | 浅色 |
| 樱花 Sakura | `yok-sakura` | 浅色 |
| 薰衣草 Lavender | `yok-lavender` | 浅色 |
| 日出 Sunrise | `yok-sunrise` | 浅色 |
| 森林 Forest | `yok-forest` | 浅色 |
| 墨夜 Ink | `yok-ink` | 深色 |
| 蜜桃 Peach | `yok-peach` | 浅色 |
| 雾蓝 Slate | `yok-slate` | 浅色 |

## Token 工具

```ts
import {
  auditContrastPairs,
  builtinThemes,
  createThemeVars
} from '@yok-ui/themes'
```

- `builtinThemes`：内置主题的名称、中文与英文标签、预览色和彩色模式元数据。
- `createThemeVars`：将结构化主题 Token 转换为可应用到页面的 CSS 变量。
- `auditContrastPairs`：检查关键前景色与背景色组合是否满足 WCAG 对比度要求。

### 从 V1 迁移

```ts
import { migrateThemeV1, yokMint } from '@yok-ui/themes'

const draft = migrateThemeV1(yokMint, 'yok-mint')
```

迁移会保留旧主题的主色、强调色、表面、尺度和层级。V1 的 `motion.fast`、`motion.normal` 是包含缓动的完整过渡值，会迁移到 `primitive.motion.transition.*`；编译器仅在可以可靠识别时将开头的时间抽取到纯时长 `primitive.motion.duration.*`。无法解析的完整值仍会保留，纯时长沿用家族默认值，并产生中文 warning。

无法自动识别的自定义分组，以及 `color.brandAlt`、`space.7` 等已知分组内的自定义 Token，会按原路径进入 `extensions.legacy` 并产生中文 warning，不会静默丢失或重复保存已映射字段。旧 CSS 变量通过 `createLegacyVariableAliases()` 指向所有原生 V2 家族均具备的规范变量。

## 开发约束

- 组件只消费 `semantic` 或 `components` Token，不直接引用 `primitive.color` 色阶。
- `primitive` 只描述颜色、字号、间距、尺寸、圆角、阴影、描边、动效和层级等设计材料。
- `docs` Token 只供文档站使用，组件包不得依赖。
- 新增或调整主题后运行 `pnpm theme:verify`。
- 新增 CSS 变量或硬编码颜色必须经过审查；确需登记时运行 `pnpm theme:baseline` 更新显式基线。

Yok UI 采用数据优先的主题结构：编译器负责确定性变量输出，审计器负责可访问性和完整性检查，兼容层负责 V1 平滑迁移。
