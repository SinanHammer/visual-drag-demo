---
modules: [styles, store, composables, components]
tags: [主题令牌, 深色默认, element-plus-dark-css-vars, AI对话面板, 打字机, 响应式]
problem_type: 架构
---

# 经验记录：ui-dark-theme-ai-panel（深色科技感主题 + AI 对话面板）

## 现象

编辑器默认是 element-plus 后台风亮色，硬编码颜色散落在 global.scss/dark.scss 与多个组件 scoped 样式；AI 生成入口是普通弹窗，无法显示消息流与阶段进度。需求要求深色科技感为默认、亮色保留、AI 改为右侧对话面板，同时零新增运行时依赖，`src/utils/aiGeneration.js` 与 `ai-backend/` 零改动。

## 根因

- 亮暗两套样式没有统一令牌层，旧变量名（如 `--main-bg-color`）直接承载颜色值，组件各自硬编码。
- AI 状态只有 `dialogVisible` 开关与 `loadingText` 文案，无法表达消息历史、阶段与取消语义；`AIGenerator.vue` 592 行同时承担状态与 UI。
- 弹层暗色依赖 `.dark ~ .el-color-picker__panel`、`.popper__arrow` 选择器 hack，与 element-plus 官方暗色机制重复。

## 失败的尝试

- 打字机去重 `animatedIds` 放在 `<script setup>` 实例内：面板 `v-if` 关闭重开整树重挂载，Set 清空，历史消息每次重开都重播动画（审查 W1）。
- 把 AI 消息原始对象放进 `reactive([])` 后再替换引用：丢响应性；补 `watchEffect` 用例后才锁定正确写法。
- `MessageItem` 只按初始 status 启动打字机，`pending → success` 不触发；`InputBar` 的 prop 名 `userInput` 与 `modelValue/update:modelValue` 契约不符。
- 原设计写「主题类在 `toggleDarkMode` action 内同步、`.home` 上保留 dark 类」，实际由 `Home.vue` 的 `isDarkMode` watch 同步、`.home` 只保留静态类；行为等价且更集中，阶段 7 按实际修订 design/spec 措辞，不改代码。

## 有效的方案

- `theme.scss` 三层令牌：基础 token + `--ed-*` 语义 token + 旧变量兼容层；深色值在 `:root`、亮色在 `html.theme-light`；`main.js` 引 element-plus 官方 dark css-vars，删除 dark.scss 与 body 弹层 hack，用语义 token 覆盖 el 关键变量（`color-mix` 派生 hover 色）。
- 主题只作用于编辑器外壳；`#editor` 画布内容与 Grid 的 `isDarkMode` prop 行为不动。
- `useAIGenerator.js` 表现层扩展 `panelOpen`/`messages`/`phase` computed：重开保留历史、清空只清消息流、生成中取消后台完成仍入消息流；`AIGenerator.vue` 重写为编排层，`AiPanel/` 五个子组件分担 UI；AIPreview 作为二级弹窗、插入后仅关预览、防重复插入。
- 打字机去重 Set 提升到模块级普通 `<script>`；800ms 收尾 timer 存句柄可取消；补 `--ed-duration-fast: 0.15s`。

## 验证证据

阶段 4/5/6 全部实跑：单测 155 passed / 1 todo（基线 134）、lint 0 error / 81 warning（基线 82，−1）、lint:style、build、check:bundle、smoke×7 全过；浏览器双主题走查与 AI 真实生成→打字机→预览→插入完整路径通过；`vr-spec-verify` 9/9 需求定位到实现、独立子 agent 审查无 CRITICAL。契约佐证：`aiGeneration.js`、后端、dependencies 零改动，无 SSE、无新增 `v-html`。阶段 6 四项修复后回归数字不变。

## 预防

- 规格里写主题类同步入口时，以实际挂载点为准；阶段 5/6 发现的文档-实现措辞偏离记入 verification.md，并在阶段 7 spec-sync 一并修订，避免主规格长期与实现矛盾。
- 用 `v-if` 控制面板显隐时，动画去重状态不能放实例内，需模块级保存。
- 对象进入 reactive 数组时直接 `reactive()` 包裹，并写响应性断言；子组件 `v-model` 用 `modelValue`/`update:modelValue` 并写测试。
- 弹窗改面板时逐条核对旧场景：`regenerate` 入口在新面板中不存在，阶段 7 同步主规格时删除该失效场景并在此记录原因。
- 范围外问题：`issues.md` #3（大屏图标空白）、#4（AI 入库双重快照）、#5（多组件重叠重试全败）、#6（框选命中恒 false，本变更浏览器走查发现）均待另立任务处理。
