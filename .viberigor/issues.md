# 范围外问题记录

开发中发现的、不属于当前任务范围的缺陷。交付时经用户同意提交到项目的问题跟踪系统。

| # | 日期 | 问题 | 来源 | 状态 |
|---|---|---|---|---|
| 1 | 2026-12-04 | `src/utils/__tests__/aiGeneration.spec.js` 重试时序测试断言偏弱：`events === ['fetch-1','retry-1','fetch-2']` 在 onRetry 于退避 sleep 之前或之后调用两种情况下都成立，无法锁定规格要求的「sleep 之前」时序。修复：在 advanceTimersByTimeAsync 前先断言 events 已含 retry-1。 | split-ai-generator 阶段 6 代码审查 | **已关闭（2026-12-05）**——断言加强 + 变异对照验证，阶段③组 4.2 |
| 2 | 2026-12-04 | `src/utils/aiGeneration.js` `normalizeComponent` 就地修改入参且依赖 generateID 副作用，与 utils 纯函数层定位不符。属原样迁移行为，零行为变更约束下不改；阶段③加固时改为不可变写入。 | split-ai-generator 阶段 6 代码审查 | **已关闭（2026-12-05）**——展开构造新对象 + 不可变断言，阶段③组 4.1 |
| 3 | 2026-12-05 | ComponentList 大屏组件分组图标渲染空白：这些组件的 `icon` 为 `el-icon-*`（Element Plus 类名），iconfont fallback 拼出的 `iconfont icon-el-icon-*` 与 iconfont.css、Element Plus 图标字形规则均不匹配。新旧实现 DOM 实测均 0 宽（iconfont 字体族生效但无 `::before` 内容），属存量外观缺陷，与 stage3 改造无关。修复方向：fallback 按前缀分流（`el-icon-*` 用 Element Plus 图标或统一换 iconfont 名）。 | stage3-perf-security 阶段 4 浏览器走查 | 待处理 |
| 4 | 2026-12-05 | AI 确认入库后需两次撤销才回到添加前：`useAIGenerator.confirmInsert` 先 `store.addComponent`（内部已 recordSnapshot）后又调 `store.recordSnapshot()`，同一状态重复入栈。用户在确认弹窗可见前无法感知，属存量行为。修复方向：去掉 confirmInsert 中的重复 recordSnapshot 或改为合并快照说明文案。 | stage3-perf-security 阶段 4 浏览器走查 | 待处理 |
| 5 | 2026-12-05 | AI 多组件生成时组件互相重叠 → 后端语义校验（parseAndValidateComponents）拒绝 → 前端 3 次重试全失败直接报错。校验与重试均按设计工作，但 deepseek 布局质量导致整次请求易失败。修复方向：后端语义校验失败时降级为警告（放行并由前端预览标记），或在 prompt 中强化互不重叠布局约束并给组件随机布点。 | stage3-perf-security 阶段 4 浏览器走查 | 待处理 |
| 6 | 2026-12-05 | `src/components/Editor/index.vue` `getSelectArea` 框选命中判定恒 false：forEach 内 `const { left, top, width, height } = getComponentRotatedStyle(component.style)` 解构出的局部 `width`/`height`（数字）遮蔽外层同名 ref，条件表达式 `x + width.value` 实为 `x + undefined = NaN`，任何框选都无法命中组件 → areaData.components 恒为空，**框选多选、组合（Ctrl+G）、拆分、水平/垂直分布（≥3 才可用）全部不可用**。浏览器实测：框选区域正确覆盖 2 个组件时 `getSelectArea()` 返回 0，几何条件逐项复算全部为 true。属存量缺陷（基线即坏），与 ui-dark-theme-ai-panel 变更无关。修复方向：解构改名（如 `sLeft/sTop/sWidth/sHeight`）或条件改用 `start.value`/`width.value`/`height.value` 显式引用；需补框选→组合的特征测试。 | ui-dark-theme-ai-panel 4.2 浏览器走查 | 待处理 |
