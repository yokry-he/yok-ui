# 主题包 Themes

`@yok-ui/themes` 是 Yok UI 的主题编译、审计与兼容包。组件通过语义 CSS 变量读取颜色、圆角、阴影、间距和状态，避免把视觉值散落在组件内部。

## 安装 Install

```bash
pnpm add @yok-ui/themes
```

## 使用方式 Usage

只使用一套主题时按需导入：

```ts
import '@yok-ui/themes/yok-light.css'
```

需要运行时切换内置主题时一次导入全部主题：

```ts
import '@yok-ui/themes/all.css'
```

`all.css` 只汇总主题变量，不会重复打包组件样式。应用应通过根节点或 `YConfigProvider` 的 `data-yok-theme` 选择生效主题。

## V2 分层

1. `primitive`：无业务含义的设计材料，例如颜色色阶、字号、间距、圆角和动效。
2. `semantic`：页面、表面、文字、操作、状态、边框、焦点、代码和控件语义。
3. `components`：仅覆盖无法由语义层推导的组件细节。
4. `docs`：文档站侧栏、目录、正文和示例块等站点 Token。

组件不得直接消费 `primitive.color` 色阶，也不得依赖 `docs` Token。

## 四个主题家族

青岚、纸墨、极光和糖果实验室分别面向生产力、阅读、开发工具和品牌表达场景。每个家族均包含亮色、暗色和高对比模式，共 12 个 V2 预设。

```ts
import { compileThemeDraft, createDefaultThemeDraft, getThemeFamily } from '@yok-ui/themes'

const draft = { ...createDefaultThemeDraft(), family: 'editorial', mode: 'dark' } as const
const compiled = compileThemeDraft(draft, getThemeFamily(draft.family))

for (const [name, value] of Object.entries(compiled.variables)) {
  document.documentElement.style.setProperty(name, value)
}
```

组合顺序固定为家族模式、密度、字体、动效、用户覆盖；相同输入会得到排序稳定且字节级一致的变量清单。

## V1 主题层级（兼容期）

- `yok-light.css`：默认清爽主题。
- `yok-clean.css`：更克制的文档和后台主题。
- `yok-candy.css`：更可爱的品牌展示主题。
- `yok-mint.css`、`yok-ocean.css`、`yok-sakura.css`、`yok-lavender.css`：轻快、多语言文档和品牌展示常用主题。
- `yok-sunrise.css`、`yok-forest.css`、`yok-ink.css`、`yok-peach.css`、`yok-slate.css`：暖色、工作台、深色阅读和企业文档主题。

当前内置主题共 12 套，并由 `builtinThemes` 统一提供元数据。Live Example、文档主题切换和 `YThemeSwitcher` 都应消费这份列表，不要在页面里维护另一份主题名称。

每项元数据包含中文名称、英文技术名称、主题说明、主色、表面色和 `colorScheme`。`yok-ink` 是内置深色主题，其余主题为浅色主题。

## 能力边界 Boundary

Themes 不包含 Vue 组件逻辑。所有视觉变量应通过主题 CSS、token 文档和组件 class 消费，避免在业务样式中污染组件库内部 DOM。

## 迁移与主题审计

`migrateThemeV1(tokens, name)` 会把旧主题映射到 V2 家族和模式，保留主色与未知扩展；`createLegacyVariableAliases()` 生成指向规范变量的旧变量别名。

`auditCompiledTheme()` 会检查正文、弱化文字、主按钮对比度、焦点环、表面层级、状态表达和必需 Token。它返回三个级别：

| 级别 | 含义 | 处理要求 |
| --- | --- | --- |
| `error` | 会造成缺失样式、不可验证的焦点或明显可访问性失败 | 合并前必须修复 |
| `warning` | 主题仍可使用，但层级或可读性有退化风险 | 应在本次变更中处理或记录理由 |
| `suggestion` | 主题 Token 无法单独证明组件实现质量 | 补充组件证据，或按建议改进组件 |

状态是否“只依赖颜色”属于组件实现事实，不能从主题颜色表推断。审计可接收证据上下文：

```ts
const issues = auditCompiledTheme(compiled, {
  evidence: {
    // 只能登记组件真实具备的线索，不能为了消除提示而虚报。
    statusNonColorCues: ['icon', 'text', 'shape']
  }
})
```

焦点环宽度必须是可静态验证的 `px` 值且不少于 `2px`。审计还要求焦点环颜色相对页面背景和基础表面都达到至少 `3:1`；`calc()`、`rem`、`thin` 等值会被视为不可可靠验证。

## 源码 Token 契约

契约工具递归扫描 `packages/**/src` 下的 `.css` 与 Vue `<style>`，检查：

- 未登记的 `--yok-*` CSS 变量；
- 十六进制颜色；
- `rgb(a)`、`hsl(a)`、`hwb()`、`lab()`、`lch()`、`oklab()`、`oklch()` 与 `color()`；
- CSS 命名色，以及渐变函数内部使用的上述颜色；
- `var()` fallback 中的原始颜色。fallback 会作为独立证据记录，不会因为位于 `var()` 中被忽略。

扫描器忽略注释和字符串。Vue 文件只扫描 `<style>`，不会把模板文案、内联演示文本或脚本字符串误判为样式。普通 CSS 属性中的命名色只在颜色相关属性中识别，例如 `color`、`background`、`border-*`、`outline-*`、`fill`、`stroke`、阴影、光标色和强调色；`animation-name: red` 与 `font-family: blue` 不会被误判。`var()` fallback 同样继承外层属性语义，因此 `animation-name: var(--name, red)` 不登记，而 `color: var(--color, red)` 会登记。

CSS 自定义属性的用途无法可靠静态判断，因此采用安全优先策略：任意 `--*` 声明值中的十六进制、现代颜色函数和命名色都纳入原始颜色证据，即使变量名看起来用于动画；普通 `var(--token)` 引用不算原始颜色，但其中的原始颜色 fallback 仍会登记。

基线 V3 对变量和原始颜色采用不同策略：

- CSS 变量按**变量名允许集**检查，允许任意新增使用次数。允许集由 V2 主题实际编译输出的 `canonical`、V1 兼容别名生成的 `legacy` 和人工审查登记的 `explicit` 组成。未进入三类允许集的变量始终失败。
- 原始颜色按 `kind + normalized value + normalized relative file + line + column` 精确匹配。删除旧位置后，即使在同一文件新位置加入相同颜色，也会作为新证据失败，必须重新审查。

日常开发与 CI 使用：

```bash
# 运行 V2 测试、源码契约和类型检查
pnpm theme:verify

# 只检查源码契约
pnpm theme:contract
```

检查失败时，输出会包含文件、行列、类型和值。处理顺序如下：

1. 原始颜色改为已有语义 Token，未知变量改为已登记变量。
2. 确实需要新视觉语义时，先在 V2 Token 模型、主题家族和文档中定义，再修改组件。
3. 重新运行 `pnpm theme:contract`，确认没有意外新增项。

### 基线更新与审查

仅当新增项经过设计系统审查、确认属于必要兼容项时运行：

```bash
pnpm theme:baseline
git diff -- scripts/theme-token-contract-baseline.json
```

不得为了让 CI 变绿而直接更新基线。基线代表已知技术债和明确许可，不是忽略列表；随意更新会永久隐藏硬编码颜色、拼错的变量名和不受主题控制的视觉分叉。`pnpm theme:baseline` 只会刷新原始颜色位置证据并重建 canonical/legacy；检测到未知变量时会拒绝写入，绝不会自动把扫描结果加入 `explicit`。新增 `explicit` 名称必须人工编辑并说明兼容原因。

审查基线差异时至少确认：

- 文件和行列与本次改动相符；
- 新变量已有规范定义和消费说明；
- 原始颜色无法由现有语义 Token 表达；
- 没有把测试文本、注释或模板文案误收录；
- 删除旧代码后，对应基线证据也同步减少；
- 颜色位置变化确实来自本次改动，而不是移动代码绕过审查；
- `explicit` 没有因拼写错误或临时组件变量无边界增长。

CI 应直接运行 `pnpm theme:verify`，禁止在 CI 中自动执行 `pnpm theme:baseline`。基线更新必须作为可人工审查的源码差异提交。
