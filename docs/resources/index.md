# 资源中心 Resources

Resources 汇总 Yok UI 的包结构、质量文档、主题资产和演进计划。这里放“如何理解和维护组件库”的材料，避免把组件使用文档和工程资源混在一起。

## 文档结构

<div class="docs-panel">
  <p class="docs-eyebrow">文档信息架构</p>
  <h2>像主流组件库一样分层，但保持 yok-ui 的轻量节奏</h2>
  <p>
    顶部导航负责真实路由切换：指南沉淀设计原则，组件承载 API 和示例，
    资源聚合包结构与质量材料，Live Example 串联真实组合路径。左侧菜单只展示当前分区相关条目，
    避免用户在组件页看到安装、包说明和区块入口混杂在一起。
  </p>
  <div class="component-pills">
    <a href="/guide/">指南路由</a>
    <a href="/components/">组件路由</a>
    <a href="/resources/">资源路由</a>
    <a href="/resources/live-examples">在线示例</a>
    <a href="/resources/api-reference">API 数据</a>
    <a href="/resources/design-system">设计系统</a>
    <a href="/resources/theme-lab">主题实验室</a>
    <a href="/resources/maturity">成熟度</a>
    <a href="/resources/release">发布中心</a>
    <a href="/resources/changelog">更新日志</a>
  </div>
</div>

## 包结构

<div class="docs-card-grid">
  <section class="docs-card">
    <h3>Core</h3>
    <p>基础组件、主题容器、数据展示和反馈组件。</p>
    <a href="/packages/core">查看 Core</a>
  </section>
  <section class="docs-card">
    <h3>Product</h3>
    <p>命令面板、复制按钮、代码块和主题切换等产品效率组件。</p>
    <a href="/packages/product">查看 Product</a>
  </section>
  <section class="docs-card">
    <h3>Admin</h3>
    <p>后台页面、筛选、表格、批量操作、审核流程和视图管理。</p>
    <a href="/packages/admin">查看 Admin</a>
  </section>
  <section class="docs-card">
    <h3>Brand</h3>
    <p>个人主页、品牌首屏、功能网格、资料卡和 Logo 展示。</p>
    <a href="/packages/brand">查看 Brand</a>
  </section>
</div>

## 质量资源

<div class="docs-card-grid">
  <section class="docs-card">
    <h3>API 参考</h3>
    <p>结构化 props、events、slots 和 types 数据中心。</p>
    <a href="/resources/api-reference">查看 API 数据</a>
  </section>
  <section class="docs-card">
    <h3>设计系统 Design System</h3>
    <p>清爽可爱的 token 层级、组件质量门槛和维护规则。</p>
    <a href="/resources/design-system">查看设计规则</a>
  </section>
  <section class="docs-card">
    <h3>主题实验室 Theme Lab</h3>
    <p>调主色、圆角和密度，生成可复制的 Yok UI CSS 变量。</p>
    <a href="/resources/theme-lab">打开主题实验室</a>
  </section>
  <section class="docs-card">
    <h3>成熟度 Maturity</h3>
    <p>追踪组件数量、结构化 API、在线示例和下一批补齐队列。</p>
    <a href="/resources/maturity">查看成熟度</a>
  </section>
  <section class="docs-card">
    <h3>支持矩阵 Support Matrix</h3>
    <p>查看 Vue、浏览器、SSR、构建工具、主题运行时和自动导入的支持边界。</p>
    <a href="/resources/support">查看支持矩阵</a>
  </section>
  <section class="docs-card">
    <h3>在线示例 Live Examples</h3>
    <p>集中查看每个组件示例的场景覆盖、运行门禁、复现导出和待复核队列。</p>
    <a href="/resources/live-examples">查看示例矩阵</a>
  </section>
  <section class="docs-card">
    <h3>发布中心 Release Center</h3>
    <p>把发布候选组件组织成 package 计划、Stable 提升队列、changelog 草稿、dry-run 产物和发布命令门禁。</p>
    <a href="/resources/release">查看发布流程</a>
  </section>
  <section class="docs-card">
    <h3>更新日志 Changelog</h3>
    <p>查看版本状态、变更类型、包级记录和每条变更的证据链接。</p>
    <a href="/resources/changelog">查看版本历史</a>
  </section>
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
    <p>组件语义、键盘、焦点和后续改进计划。</p>
    <a href="/guide/accessibility">查看无障碍规范</a>
  </section>
  <section class="docs-card">
    <h3>路线图 Roadmap</h3>
    <p>从可用组件库走向稳定版本的阶段计划。</p>
    <a href="/guide/roadmap">查看路线图</a>
  </section>
</div>

## 场景区块与示例

<div class="docs-card-grid">
  <section class="docs-card">
    <h3>命令中心 Command Center</h3>
    <p>命令面板、按钮、代码块和复制动作组成的效率入口。</p>
    <a href="/blocks/command-center">查看区块</a>
  </section>
  <section class="docs-card">
    <h3>产品设置 Product Settings</h3>
    <p>用于产品配置页的组合式表单与设置面板示例。</p>
    <a href="/blocks/product-settings">查看区块</a>
  </section>
</div>

## 维护清单

<div class="docs-card-grid">
  <section class="docs-card">
    <h3>新增组件</h3>
    <p>先更新 registry，再补组件页、API 表、可访问性说明和对应包页，确保索引自动同步。</p>
  </section>
  <section class="docs-card">
    <h3>新增主题</h3>
    <p>先补 token，再跑对比度检查，最后在 Theming 与 Token Reference 中记录使用边界。</p>
  </section>
  <section class="docs-card">
    <h3>新增区块</h3>
    <p>先沉淀页面模式，再判断是否需要把复用片段提升成 Product 或 Admin 组件。</p>
  </section>
</div>
