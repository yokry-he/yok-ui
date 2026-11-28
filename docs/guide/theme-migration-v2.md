# 主题工作台与 V2 迁移

[打开主题工作台](/resources/theme-lab)。选择青岚、纸墨、极光或糖果实验室后，可分别预览日间、夜间和高对比外观。每个家族有自己的字体、控件高度、圆角和表面层次。顶部外观设置决定整站外观，工作台配置仅作用于预览。

## 编辑和验证

1. 在主题配置中选择家族、模式与品牌色。密度和字体保留“沿用家族”时，切换家族也会切换到相应的设计值。
2. 在主页、文档、组件、状态四种场景中检查变化。使用设备宽度和内容样本查看小屏布局、长文本、日文或大字号。在手机上点“主题配置”和“审计与导出”打开底部面板。
3. 展开“高级令牌”，选择令牌路径后输入值。例如修改 `semantic.focus.ringColor` 可以改变键盘焦点环。撤销与重做按编辑顺序回放，恢复预设保留当前家族与模式。
4. 审计结果列出失败项的原因和修正方向。“定位问题”会切换至相应的预览状态。严重错误会阻止生成正式主题包。

## 保存、分享与导入

工作台在本浏览器保存草稿，重新打开时自动恢复。同源标签页能同步保存的编辑。分享链接把草稿放入 URL 的片段；内容过长时请下载 JSON，再由对方使用“导入 JSON”。存储不可用时仍可导出文件，导入失败时会显示对应字段的错误。需要继续使用旧的令牌编辑、报告和清单功能时可打开 [V1 主题实验室](/resources/theme-lab-v1)。

## 选择导出格式

| 格式 | 用途 |
| --- | --- |
| CSS 变量 | 将生成的样式应用到目标容器，含旧版组件使用的变量别名 |
| TypeScript 配置 | 将有类型的主题草稿加入项目源码 |
| JSON 草稿 | 保存或传递可继续编辑的完整配置 |
| Vue Provider | 将主题应用到单个应用区块 |
| 差异补丁 | 审阅当前配置相对官方预设的改动 |
| npm 主题包 | 下载独立的本地包，在消费项目执行 `pnpm add ./文件名.tgz`，按包内 README 引入样式 |

## 在 Vue 应用中使用

```vue
<script setup lang="ts">
import { YButton, YConfigProvider } from '@yok-ui/core'
import '@yok-ui/core/style.css'
</script>

<template>
  <YConfigProvider theme-family="editorial" theme-mode="dark" theme-motion="subtle">
    <YButton variant="primary">保存设置</YButton>
  </YConfigProvider>
</template>
```

嵌套 Provider 可以局部切换模式、覆盖令牌，Select、Tooltip、Modal 的弹层使用最近的主题容器。显式指定浮层目标时，应选择希望继承外观的容器。

原有 `theme="yok-sakura"`、`tokens` 和 12 套主题的 CSS 导入路径继续可用。全局偏好优先读取 V2，兼容 V1 存档。跟随系统时保留所选家族，日夜外观由系统决定。V2 的高对比预设使用浅底高对比配色。
