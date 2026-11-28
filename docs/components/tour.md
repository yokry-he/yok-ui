<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const current = ref(0)
const tourSteps = [
  {
    title: '搜索组件文档',
    description: '使用搜索快速前往组件、指南和示例。',
    target: '#tour-doc-search'
  },
  {
    title: '查看示例源码',
    description: '展开当前示例、复制源码并构建最小复现。',
    target: '#tour-doc-source'
  },
  {
    title: '完成发布验证',
    description: '发布前检查 API、键盘操作说明和文档构建结果。',
    target: '#tour-doc-ship'
  }
]
const setup = `import { ref } from 'vue'
import { YButton, YTour } from '@yok-ui/core'

const open = ref(false)
const current = ref(0)
const tourSteps = ${JSON.stringify(tourSteps, null, 2)}`
const code = `<YTour
  v-model:open="open"
  :steps="tourSteps"
  :current="current"
  skip-text="跳过引导"
/>`
</script>

# 漫游式引导 Tour

Tour 用于产品引导、功能发现和逐步新手教程。它参考主流组件库的产品引导模式：用弹层解释当前步骤，用目标高亮把说明绑定到真实界面元素。

::: tip 提示 TIP
`YTour` 文档已按 Select 页面同一套结构组织：每个场景独立成段，示例块保留 TS/JS 切换、复制代码和展开源码，API 与可访问性约定集中在页尾。
:::

## 产品展示 Product guidance {#tour-product-guidance}

<DocDemo
  title="产品展示 Product guidance"
  description="适合首次进入页面、重大功能发布或复杂工作台的分步说明。"
  :code="code"
  :setup="setup"
  :usage="['controlled open', 'target spotlight', 'finish event']"
>
  <div class="demo-stack">
    <div class="demo-row">
      <YButton variant="primary" @click="open = true">开始引导</YButton>
      <YButton id="tour-doc-search" variant="secondary">搜索文档</YButton>
      <YButton id="tour-doc-source" variant="secondary">查看源码</YButton>
      <YButton id="tour-doc-ship" variant="secondary">发布验证</YButton>
    </div>
    <YTour
      v-model:open="open"
      :steps="tourSteps"
      :current="current"
      skip-text="跳过引导"
      @update:current="(index) => current = index"
    />
  </div>
</DocDemo>

## 使用说明 Usage notes {#tour-usage-notes}

- `steps` 是数据源，`target` 可以传 CSS 选择器或 HTMLElement。
- `open` 和 `current` 都保持受控，适合接入路由状态、用户偏好和埋点。
- 最后一步点击完成时会触发 `finish`，同时请求 `update:open=false`。
- Tour 用于短流程引导，不适合替代复杂表单、Modal 或整页帮助中心。

## 接口说明 Tour API {#tour-api}

<ComponentApiSection name="YTour" />

## 无障碍访问 Accessibility {#accessibility}

- Tour 面板使用 `role="dialog"` 和 `aria-modal="true"`，标题作为可访问名称。
- 打开后通过统一弹层能力进行焦点锁定、滚动锁定和 Escape 关闭。
- 高亮目标只作为视觉说明，`spotlight` 使用 `aria-hidden`，不会新增焦点停留点。
- 上一步、下一步、完成和跳过都是原生按钮，可用 Enter / Space 操作。
