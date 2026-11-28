# 更新日志

## 正式版 0.2.0 · 2026-11-28

本次发布包含 9 个 npm 包。core、themes、hooks、icons、resolver、product、admin、brand 升级到 0.2.0，i18n 首次公开发布。

- **主题**。通过主色和风格生成浅色或暗色主题，在「外观设置 → 我的主题」实时预览、命名和保存。主按钮、焦点、选中态和状态标签随主题切换。
- **组件交互**。单选标签与圆点垂直居中；评分支持半星和方向键焦点移动；选择面板支持 Escape 关闭并返回触发控件。修复 Safari 在窄屏下标签输入框溢出。
- **按需加载**。通过组件子路径导入组件、类型和样式；使用 resolver 时可自动带入所需组件样式。
- **语言适配**。可选的 @yok-ui/i18n 将 Vue I18n 当前语言同步给组件。

[安装和升级指南](/guide/installation) · [查看 npm 上的 0.2.0](https://www.npmjs.com/package/@yok-ui/core/v/0.2.0)

<VersionHistory />

## 维护规则 Maintenance rule

<div class="docs-card-grid">
  <section class="docs-card">
    <h3>版本状态要明确</h3>
    <p>候选版本、当前基线、正式发布和 hotfix 应使用不同状态，避免把计划、草稿和已发布版本混在一起。</p>
  </section>
  <section class="docs-card">
    <h3>变更要能追溯</h3>
    <p>每条 changelog 都应该链接到 Release Center、Maturity、API Reference 或包页证据，方便复核来源。</p>
  </section>
  <section class="docs-card">
    <h3>按包组织</h3>
    <p>组件库采用 Core、Product、Admin、Brand 多包路线，版本记录需要保留 package scope，避免长列表失去维护边界。</p>
  </section>
</div>
