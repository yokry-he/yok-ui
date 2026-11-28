<script setup lang="ts">
import { ref } from 'vue'

const quantity = ref(4)
const rating = ref(4.5)
const budget = ref(1200)
const threshold = ref(80)
const numberState = ref('预算：1200')

const basicCode = [
  '<script setup lang="ts">',
  "import { ref } from 'vue'",
  "import { YInputNumber } from '@yok-ui/core'",
  '',
  'const quantity = ref(4)',
  '</' + 'script>',
  '',
  '<template>',
  '  <YInputNumber v-model="quantity" label="数量" :min="0" :max="12" />',
  '</template>'
].join('\n')

const precisionCode = [
  '<script setup lang="ts">',
  "import { ref } from 'vue'",
  "import { YInputNumber } from '@yok-ui/core'",
  '',
  'const rating = ref(4.5)',
  '</' + 'script>',
  '',
  '<template>',
  '  <YInputNumber v-model="rating" label="评分" :min="0" :max="5" :step="0.5" :precision="1" />',
  '</template>'
].join('\n')

const controlsSetup = [
  "import { ref } from 'vue'",
  "import { YInputNumber } from '@yok-ui/core'",
  '',
  'const budget = ref(1200)',
  "const numberState = ref('预算：1200')",
  '',
  'function handleBudgetChange(value: number | null) {',
  "  numberState.value = `预算：${value ?? '空'}`",
  '}'
].join('\n')

const controlsCode = [
  '<template>',
  '  <YInputNumber v-model="budget" label="预算" :step="100" :controls="false" @change="handleBudgetChange" />',
  '  <p>{{ numberState }}</p>',
  '</template>'
].join('\n')

const stateSetup = [
  "import { ref } from 'vue'",
  "import { YInputNumber } from '@yok-ui/core'",
  '',
  'const threshold = ref(80)'
].join('\n')

const stateCode = [
  '<template>',
  '  <YInputNumber',
  '    v-model="threshold"',
  '    label="覆盖率阈值"',
  '    :min="0"',
  '    :max="100"',
  '    :step="5"',
  '    error="发布前必须复核覆盖率阈值。"',
  '  />',
  '</template>'
].join('\n')

function handleBudgetChange(value: number | null) {
  numberState.value = `预算：${value ?? '空'}`
}
</script>

# 数字输入框 Input Number

Input Number 用于输入受控数字，适合数量、价格、评分、阈值和后台配置项。

当前版本提供原生数字输入、加减按钮、最小/最大值、步进、精度归一化、错误状态和键盘上下键操作。

::: tip 提示 TIP
`YInputNumber` 文档已按 Select 页面同一套结构组织：每个场景独立成段，示例块保留 TS/JS 切换、复制代码和展开源码，API 与可访问性约定集中在页尾。
:::

## 有界数量 Bounded quantity {#input-number-bounded-quantity}

<DocDemo
  title="有界数量 Bounded quantity"
  description="min 和 max 会限制可提交值，适合数量、库存和分页大小。"
  :code="basicCode"
  :usage="['min', 'max', 'step']"
>
  <YInputNumber v-model="quantity" label="数量" :min="0" :max="12" />
  <p class="demo-note">数量：{{ quantity }}</p>
</DocDemo>

## 精度 Precision {#input-number-precision}

<DocDemo
  title="精度 Precision"
  description="step 与 precision 组合适合评分、折扣、比例等小数输入。"
  :code="precisionCode"
  :usage="['step', 'precision', 'decimal']"
>
  <YInputNumber v-model="rating" label="评分" :min="0" :max="5" :step="0.5" :precision="1" />
  <p class="demo-note">评分：{{ rating }}</p>
</DocDemo>

## 无控制器 Without controls {#input-number-without-controls}

<DocDemo
  title="无控制器 Without controls"
  description="关闭 controls 后保留原生数字输入，适合预算、金额等用户习惯直接键入的字段。"
  :code="controlsCode"
  :setup="controlsSetup"
  :usage="['controls=false', 'keyboard input', 'change']"
>
  <YInputNumber v-model="budget" label="预算" :step="100" :controls="false" @change="handleBudgetChange" />
  <p class="demo-note">{{ numberState }}</p>
</DocDemo>

## 错误状态 Error state {#input-number-error-state}

<DocDemo
  title="错误状态 Error state"
  description="错误态用于表单校验或发布前检查，输入框会同步 aria-invalid。"
  :code="stateCode"
  :setup="stateSetup"
  :usage="['error', 'aria-invalid', 'review state']"
>
  <YInputNumber
    v-model="threshold"
    label="覆盖率阈值"
    :min="0"
    :max="100"
    :step="5"
    error="发布前必须复核覆盖率阈值。"
  />
</DocDemo>

## 使用说明 Usage notes {#input-number-usage-notes}

设置精度后，输入小数时保留当前草稿，离开输入框或点击步进按钮时再格式化。

- `modelValue` 可以是 `number` 或 `null`，空输入会以 `null` 表达。
- `size` 未显式传入时会读取 `YConfigProvider`，适合和 Input、Textarea、Select 保持同一表单密度。
- `precision` 会在提交时归一化显示值，建议和 `step` 一起设计。
- 关闭 `controls` 不会移除键盘能力，用户仍可直接输入或用方向键调整。
- 数量、库存和分页大小应明确设置 `min`、`max` 和 `step`，避免只靠后端校验兜底。
- 金额、预算等字段通常更适合隐藏步进器，让用户直接键入完整数值。
- 移动端场景应使用短标签和清晰范围，避免步进器占用过多输入空间。
- 键盘路径需要覆盖 ArrowUp、ArrowDown、Tab 到达加减按钮以及错误态下的读屏提示。
- 金额输入如果需要货币格式化，建议在业务层配合前后缀或专门的 MoneyInput 组件。

## 接口说明 Input Number API {#input-number-api}

<ComponentApiSection name="YInputNumber" />

## 无障碍访问 Accessibility {#accessibility}

- 使用原生 `input type="number"`，保留浏览器数字输入语义。
- 同步设置 `min`、`max`、`step`、`aria-valuemin`、`aria-valuemax` 和 `aria-valuenow`。
- 加减按钮使用明确的 `aria-label`。
- 错误信息使用 `role="alert"`，输入框同步设置 `aria-invalid`。
