---
modules: [utils, composables, components]
tags: [aiGeneration, composable拆分, onRetry, 指数退避, 组件拆分]
problem_type: 架构
---

# 经验记录：split-ai-generator（拆 592 行 AIGenerator.vue）

## 现象

AIGenerator.vue 单文件 592 行，模板接线、状态管理、AI 编排、HTTP 调用、校验、样式全部混在一起；无法单测，改动牵一发动全身。

## 根因

对话框组件按"一个文件干所有事"演化而成：纯逻辑（画布上下文计算、prompt 模板、重试调用、组件规范化）与 Vue 响应式编排耦合在同一段 script 中，纯函数没有独立的可测单元。

## 失败的尝试

无。

## 有效的方案

三层拆分模式：utils 纯函数（显式传参、无 Vue/store 依赖，副作用经回调反转——`fetchGeneratedComponents(prompt, { onRetry })` 的 onRetry 在退避 sleep **之前**调用以保持"第 N 次重试..."文案时序）→ composable 编排（useAIGenerator 返回 25 键含 store，供模板绑定；ElMessage 副作用留在编排层）→ 组件接线（script setup 解构，模板与样式零改动）。保持行为零变化的关键：导出键清单与模板绑定逐一核对，模板从未使用的 computed（previewScale）不导出。

## 验证证据

16 例新单测（fake timers 断言退避时序）+ 存量 128 用例全绿；lint 0 error / 84 warning；build 通过；8 路径浏览器走查（evaluateScript 页内脚本，内置浏览器指针在面板未打开时不可用）。证据记录在变更 verification.md。

## 预防

- 拆"上帝组件"时先按纯函数/编排/接线切层，纯逻辑下沉 utils 后单测才有落点；副作用（消息提示、重试回调）留在编排层或经参数回调注入。
- 内置浏览器 QA 环境因素：标签页 hidden 时 CSS transitionend 不触发，el-dialog 离场动画挂起 → 取消后 overlay 视觉不消失，属环境假象非回归；对照旧代码复现可排除。
- 指数退避测试用 `vi.useFakeTimers()` + `advanceTimersByTimeAsync`，事件数组断言回调相对请求的时序。
- 遗留（记入 .viberigor/issues.md）：重试时序断言可加强；normalizeComponent 就地改入参待阶段③改不可变。
