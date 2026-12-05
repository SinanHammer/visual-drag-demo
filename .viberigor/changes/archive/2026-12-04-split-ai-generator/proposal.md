# Proposal

## Why

`src/components/AIGenerator.vue`（592 行）是阶段②最后一个大文件：script 部分（136–469 行，约 333 行）把对话框 UI 状态、画布上下文/prompt 增强、带重试 API 调用、组件规范化、生成编排、入库确认全部塞在组件里，纯逻辑无法单测。拆分后 AIGenerator.vue <300 行，AI 生成链路的纯函数获得单测覆盖，为阶段③的 ai-backend 加固提供测试抓手。

## Classification

- **Type**: refactor
- **Level**: L2（复杂度 C1 局部——组件仅被 Toolbar.vue:154 使用，无 props/emits 对外契约；风险 R2 涉及 AI 生成链路但不触碰画布核心链路。拆分不改对外接口，取 L2）
- **流程**: 完整阶段 1–7；无检查点（L2 不分段），单次提交序列

## What Changes

- 新建 `src/utils/aiGeneration.js`：搬移 5 个不依赖 Vue 响应式的纯函数/模块级函数——`buildCanvasContext`（改为接收 canvas+components 参数）、`calculateAvailableSpace`、`buildEnhancedPrompt`、`normalizeComponent`、`fetchGeneratedComponents`（原 fetchWithRetry，loadingText/retryCount 副作用改为 onRetry 回调）。
- 新建 `src/composables/useAIGenerator.js`：搬移全部响应式状态（对话框/加载/预览阶段）、computed 与 generate/regenerate/confirm 编排，调用 utils 纯函数；遵循 split-main-store 的"显式传参、不引 store 循环"模式。
- `AIGenerator.vue` 瘦身为模板 + 样式 + `useAIGenerator()` 接线，目标 <300 行。
- 新增 `src/utils/__tests__/aiGeneration.spec.js`：normalizeComponent、buildEnhancedPrompt、calculateAvailableSpace、fetchGeneratedComponents 重试行为单测。
- **BREAKING**: 无。

## Existing Behavior To Preserve

以代码与现有行为为准，全部保持不变：

1. 对外契约：`<AIGenerator />` 无 props、无 emits，Toolbar 用法不变；AIPreview 的 props（visible/components/canvas/component-states/is-confirming）与 close/confirm 事件不变。
2. 生成流程时序：进度 20→40→60→75→100、loadingText 各阶段文案、800ms 后 loading 复位、重试指数退避（1s/2s）与最多 2 次重试、`retryCount` 显示逻辑。
3. 校验链路顺序与行为：normalizeComponent 字段补全 → validateComponent 失败即跳过该组件 → validateAndClamp 裁剪 → validateComponentsAgainstExisting（minSpacing 20）→ 无效组件 warning 文案 → 全部失败抛错文案。
4. 确认入库行为：逐个 addComponent 到末位 + recordSnapshot + 成功文案 + 状态清空 + 关对话框；详细预览确认的 isConfirming 生命周期。
5. 阶段切换：openDialog 重置、handleCancel 在 preview 阶段回 input、regenerate 回 input 重生成。
6. `validateRequiredFields` 导入（当前未使用，eslint warning 存量之一）保持不动，不顺手清理。

注：fetchWithRetry 中 retryCount/loadingText 由组件内 ref 副作用改为 onRetry 回调，回调内容与原赋值语句逐字一致，行为不变。

## Acceptance Criteria

1. `AIGenerator.vue` 拆分后 <300 行；`src/utils/aiGeneration.js` 与 `src/composables/useAIGenerator.js` 各 <300 行。
2. `npm run test:unit` 全绿（基线 112 passed / 1 todo，不新增失败），新增 aiGeneration 单测 ≥6 例。
3. `npm run lint:check` 0 error，warning 数 ≤84。
4. `npm run build` 通过。
5. 浏览器走查 AI 对话框主路径（可实测部分）：打开对话框、空输入提示、取消/重新生成切换、后端不可达时重试与错误提示正常；预览/入库路径以单测 + 现有 store 测试佐证。
6. Toolbar 的 AI 入口按钮行为与拆分前一致。

## Capabilities

### New Capabilities

- `ai-generation`: AI 辅助生成链路契约——画布上下文构建与 prompt 增强、带重试的 /api/generate 调用、组件规范化与校验裁剪、预览确认入库。

### Modified Capabilities

- 无（本次为行为保持的重构，ai-generation 为补记的新能力）。

## Impact

- 代码：`src/components/AIGenerator.vue`（瘦身）、`src/utils/aiGeneration.js`、`src/composables/useAIGenerator.js`（均新建）；Toolbar.vue 与 AIPreview.vue 零改动。
- 风险点：fetchWithRetry 的重试状态副作用改回调后，loading 文案时序需逐字一致；generate 编排搬移到 composable 后 store 引用方式（useMainStore 在 composable 内部调用，Pinia active 实例时序）需确认组件挂载后才创建 store 的现有假设不变。
- 文档：architecture.md 的 composables 行与 AI 链路数据流在拆分后需更新（阶段 7 处理）。
- 回退方式：单次提交序列，拆分与测试一次落地，失败可整体回退。
