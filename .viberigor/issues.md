# 范围外问题

开发中发现的、不属于当前任务范围的缺陷。交付时经用户同意提交到项目的问题跟踪系统。

提交方式：gh
提交位置：当前仓库（SinanHammer/visual-drag-demo）

## I-001 重试时序测试断言无法锁定 onRetry 在 sleep 之前

- 状态：已修复（`70eccb1`）
- 严重程度：中
- 发现于：2026-12-04，split-ai-generator，阶段 6，提交 `49aa67b`
- 位置：`src/utils/__tests__/aiGeneration.spec.js`
- 现象：`events === ['fetch-1','retry-1','fetch-2']` 在 onRetry 于退避 sleep 之前或之后调用两种情况下都成立，无法锁定规格要求的「sleep 之前」时序。
- 预期：断言能区分两种时序，onRetry 必须在 sleep 之前调用。
- 复现：分别把 onRetry 放在 sleep 前后运行该测试，两种实现均通过。
- 影响：时序回归无法被测试捕获。
- 范围外的原因：属 split-ai-generator 阶段 6 代码审查发现，不在该任务验收范围。
- 补充：2026-12-05 阶段③组 4.2 断言加强 + 变异对照验证后修复。

## I-002 normalizeComponent 就地修改入参且依赖 generateID 副作用

- 状态：已修复（`70eccb1`）
- 严重程度：中
- 发现于：2026-12-04，split-ai-generator，阶段 6，提交 `49aa67b`
- 位置：`src/utils/aiGeneration.js`
- 现象：normalizeComponent 就地修改入参且依赖 generateID 副作用，与 utils 纯函数层定位不符。
- 预期：normalizeComponent 为纯函数，不修改入参、无外部副作用。
- 复现：传入组件对象调用后原对象被改动。
- 影响：调用方难以推理数据流，与 utils 层定位不符。
- 范围外的原因：属原样迁移行为，零行为变更约束下不改。
- 补充：2026-12-05 阶段③组 4.1 改为不可变写入 + 不可变断言后修复。

## I-003 ComponentList 大屏组件分组图标渲染空白

- 状态：已提交 #3
- 严重程度：低
- 发现于：2026-12-05，stage3-perf-security，阶段 4，提交未核实
- 位置：`src/components/ComponentList.vue`、`src/custom-component/component-list.js`
- 现象：大屏组件分组的 `icon` 为 `el-icon-*`（Element Plus 类名），iconfont fallback 拼出的 `iconfont icon-el-icon-*` 与 iconfont.css、Element Plus 图标字形规则均不匹配；新旧实现 DOM 实测均 0 宽（iconfont 字体族生效但无 `::before` 内容）。
- 预期：大屏组件分组图标正常显示。
- 复现：浏览器打开组件列表并展开大屏组件分组，DOM 实测图标元素宽度为 0。
- 影响：存量外观缺陷，不影响功能，与 stage3 改造无关。
- 范围外的原因：stage3-perf-security 阶段 4 浏览器走查发现，不在该任务范围。
- 补充：2026-12-06 经用户同意提交，远端 #3（https://github.com/SinanHammer/visual-drag-demo/issues/3）。

## I-004 AI 确认入库后需两次撤销才回到添加前

- 状态：已修复（`4451dda`）
- 严重程度：中
- 发现于：2026-12-05，stage3-perf-security，阶段 4，提交未核实
- 位置：`src/composables/useAIGenerator.js:107-114`、`:229-252`（修复前）
- 现象：`insertMessageComponents` 与 `confirmInsertDetailed` 在循环 `addComponent`（内部已 `recordSnapshot`）后仍各调一次 `store.recordSnapshot()`，同一状态重复入栈；用户确认入库后需两次撤销才回到添加前。
- 预期：一次入库只在撤销栈增加一条快照，一次撤销即回到添加前。
- 复现：AI 生成多组件并确认入库后连续撤销，需两次才回到插入前。
- 影响：用户在确认弹窗可见前无法感知，属存量行为。
- 范围外的原因：stage3-perf-security 阶段 4 浏览器走查发现，不在该任务范围。
- 补充：2026-12-06 在 ui-dark-theme-ai-panel 阶段 5/6 复现为 S4；经用户同意不新建公开 issue，随 S4 修复一并处理，删除两处多余 `recordSnapshot()` 并补撤销栈深度断言。

## I-005 AI 多组件重叠被语义校验拒绝，3 次重试全失败

- 状态：已提交 #4
- 严重程度：中
- 发现于：2026-12-05，stage3-perf-security，阶段 4，提交未核实
- 位置：`src/utils/aiComponentValidation.js:33-37`、`src/utils/aiGeneration.js:94`
- 现象：AI 多组件生成时组件互相重叠，后端语义校验（`parseAndValidateComponents`）拒绝，前端 3 次重试全部失败并直接报错。
- 预期：重叠布局经重试后能生成可用组件，或明确告知用户原因而非重试耗尽。
- 复现：通过 AI 面板输入会产生多组件重叠的需求描述，生成后组件互相重叠，语义校验拒绝，重试 3 次均失败。
- 影响：校验与重试均按设计工作，但 deepseek 布局质量导致整次请求易失败。
- 范围外的原因：stage3-perf-security 阶段 4 浏览器走查发现，不在该任务范围。
- 补充：2026-12-06 经用户同意提交，远端 #4（https://github.com/SinanHammer/visual-drag-demo/issues/4）；远端编号与本地条目号不同，因 GitHub issue 与 PR 共用编号。

## I-006 Editor 框选命中判定恒 false，组合/拆分/分布不可用

- 状态：已提交 #5
- 严重程度：高
- 发现于：2026-12-05，ui-dark-theme-ai-panel，阶段 4，提交未核实
- 位置：`src/components/Editor/index.vue:229-230`
- 现象：`getSelectArea` 的 forEach 内 `const { left, top, width, height } = getComponentRotatedStyle(component.style)` 解构出的局部 `width`/`height`（数字）遮蔽外层同名 ref，条件表达式 `x + width.value` 实为 `x + undefined = NaN`，任何框选都无法命中组件，`areaData.components` 恒为空。
- 预期：框选区域覆盖组件时应命中组件，支持框选多选、组合（Ctrl+G）、拆分与水平/垂直分布。
- 复现：浏览器实测，框选区域正确覆盖 2 个组件时 `getSelectArea()` 返回 0，几何条件逐项复算全部为 true。
- 影响：框选多选、组合（Ctrl+G）、拆分、水平/垂直分布（≥3 才可用）全部不可用。属存量缺陷（基线即坏），与 ui-dark-theme-ai-panel 变更无关。
- 范围外的原因：ui-dark-theme-ai-panel 阶段 4.2 浏览器走查发现，不在该任务范围。
- 补充：2026-12-06 经用户同意提交，远端 #5（https://github.com/SinanHammer/visual-drag-demo/issues/5）；远端编号与本地条目号不同，因 GitHub issue 与 PR 共用编号。
