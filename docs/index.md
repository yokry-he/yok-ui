---
layout: page
title: Yok UI 组件库
---

<script setup>
import DocsThemeHome from './.vitepress/components/DocsThemeHome.vue'
</script>

<div class="yok-home-page">

<DocsThemeHome />

## 质量文档

<div class="docs-card-grid">
  <section class="docs-card">
    <h3>设计令牌 Token Reference</h3>
    <p>颜色、圆角、间距、阴影和动效 token 的完整说明。</p>
    <a href="/guide/token-reference">查看设计令牌</a>
  </section>
  <section class="docs-card">
    <h3>色彩对比度 Color Contrast</h3>
    <p>主题 token 的 WCAG AA 对比度检查和新增主题规则。</p>
    <a href="/guide/color-contrast">查看对比度</a>
  </section>
  <section class="docs-card">
    <h3>无障碍访问 Accessibility</h3>
    <p>记录当前组件的语义、键盘、焦点和后续改进计划。</p>
    <a href="/guide/accessibility">查看无障碍规范</a>
  </section>
  <section class="docs-card">
    <h3>API 约定</h3>
    <p>统一 Props、Slots、Events 和 Types 表格，让文档持续可维护。</p>
    <a href="/guide/component-api">查看 API 规则</a>
  </section>
  <section class="docs-card">
    <h3>路线图 Roadmap</h3>
    <p>从组件覆盖走向稳定版本的阶段计划。</p>
    <a href="/guide/roadmap">查看路线图</a>
  </section>
</div>

## 包结构

<div class="docs-card-grid">
  <section class="docs-card">
    <h3>Core</h3>
    <p>基础组件和主题容器，所有场景共享。</p>
    <div class="component-pills">
      <span>YButton</span><span>YInput</span><span>YSelect</span><span>YModal</span>
    </div>
  </section>
  <section class="docs-card">
    <h3>Product</h3>
    <p>个人产品、效率工具和开发者工具组件。</p>
    <div class="component-pills">
      <span>YCommandPalette</span><span>YCopyButton</span>
    </div>
  </section>
  <section class="docs-card">
    <h3>Admin</h3>
    <p>后台管理场景组件进入 Phase 2，可组合出列表页和控制台。</p>
    <div class="component-pills">
      <span>YPageHeader</span><span>YMetricCard</span><span>YSearchPanel</span>
    </div>
  </section>
  <section class="docs-card">
    <h3>Brand</h3>
    <p>品牌展示组件进入 Phase 3，可组合个人主页、作品集和产品官网首屏。</p>
    <div class="component-pills">
      <span>YBrandHero</span><span>YFeatureGrid</span><span>YProfileCard</span>
    </div>
  </section>
</div>

</div>
