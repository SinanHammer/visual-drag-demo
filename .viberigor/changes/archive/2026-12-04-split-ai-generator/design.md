# Design

## Context

`AIGenerator.vue` 当前 592 行，script 段（136–469）承载全部逻辑。拆分遵循 split-main-store 已确立的模式（见归档 `.viberigor/changes/archive/2026-12-04-split-main-store/knowledge.md`）：纯逻辑与响应式状态分层、显式传参、不引 store 循环依赖。该次拆分的教训是"逐项列出 facade 导出键"——本次模板绑定名逐一对应 composable 返回键，防止漏导出。

约束：

- 组件无 props/emits 对外契约，模板绑定名是与自身的唯一耦合，拆分时模板零改动。
- `useMainStore()` 在组件 setup 内调用（Pinia active 实例时序），搬移到 composable 后仍由组件 setup 触发，时序不变。
- `validateRequiredFields` 是未使用的导入（eslint warning 存量），必须保留一处未使用导入，warning 数才能 ≤84。

## Goals / Non-Goals

**Goals:**

- 纯函数层（utils）可脱离 Vue 单测。
- 响应式编排层（composable）可独立于模板演进。
- AIGenerator.vue 只剩模板 + 样式 + 接线，<300 行。

**Non-Goals:**

- 不改 AI 对话框任何 UI/交互行为（proposal 的 6 条行为保持清单）。
- 不清理 `validateRequiredFields` 死导入（阶段②已定不顺手清理）。
- 不动 ai-backend、AIPreview、Toolbar。
- 不为 composable 写组件挂载测试（阶段③如需再加）。

## Impact Analysis

- **Direct changes**：
  - 新建 `src/utils/aiGeneration.js`：`buildCanvasContext(canvas, components)`、`calculateAvailableSpace(components, canvas)`、`buildEnhancedPrompt(userPrompt, canvasInfo)`、`normalizeComponent(component)`、`fetchGeneratedComponents(prompt, { maxRetries, onRetry })`。
  - 新建 `src/composables/useAIGenerator.js`：全部 ref/computed、`generate/regenerate/confirmInsert/confirmInsertDetailed` 编排、`openDialog/handleCancel`。
  - `src/components/AIGenerator.vue`：script 段替换为 `const { ... } = useAIGenerator()` 解构接线。
  - 新建 `src/utils/__tests__/aiGeneration.spec.js`。
- **Upstream / downstream and interfaces**：唯一消费者 Toolbar.vue:154 的 `<AIGenerator />` 不变；`AIPreview.vue` 的 props/事件不变；`@/schemas/component.schema`、`@/utils/componentValidator`、`@/utils/generateID`、`@/store` 的导入方由组件改为 composable/utils，模块本身零改动。
- **Existing data and state**：无持久化数据、无缓存、无配置变化；store 读写方式（`canvasStyleData`、`componentData`、`addComponent`、`recordSnapshot`）与调用顺序不变。

## Decisions

1. **纯函数放 utils，编排放 composable，组件只接线。**
   备选：全部搬进 composable（单文件即可）。否——纯函数混在 composable 里仍需挂载组件才能测，达不到"AI 链路纯函数获得单测覆盖"的目标；备选：拆成 5 个单函数文件。否——它们同属一条生成链路，单文件内聚更符合现有 `utils/` 粒度（如 `componentValidator.js`）。
2. **`buildCanvasContext` 参数化 `(canvas, components)`。**
   原函数闭包读 store，不可测。改为显式传参后 store 读取上移到 composable 的 `generate` 里。与 split-main-store 的"显式传参"决策一致。
3. **`fetchWithRetry` 改名 `fetchGeneratedComponents`，副作用改 `onRetry` 回调。**
   签名 `fetchGeneratedComponents(prompt, { maxRetries = 2, onRetry } = {})`；`onRetry(attempt)` 在退避等待**之前**调用（原 `retryCount.value = attempt; loadingText.value = ...` 两条赋值逐字进回调体，时序不变）。`console.warn` 留在 utils 内。改名理由：utils 层不应保留"WithRetry"这类实现细节命名，导出名描述用途。
4. **ElMessage / 对话框状态留在 composable，不上移 utils。**
   消息提示和阶段切换依赖用户交互上下文，属编排职责；utils 保持零 UI 依赖。
5. **composable 返回键与模板绑定名逐一对应。**
   导出清单（模板用到的全部）：`dialogVisible, userInput, loading, progress, progressStatus, loadingText, retryCount, stage, previewComponents, componentStates, showDetailedPreview, isConfirming, previewScale, previewCanvasWidth, previewCanvasHeight, hasValidationErrors, validationErrors, getPreviewItemStyle, openDialog, handleCancel, generate, regenerate, confirmInsert, confirmInsertDetailed`。`PREVIEW_MAX_WIDTH` 仅被 `previewScale` 使用、模板未引用（已核对），留在 composable 内部不导出。
6. **未使用的 `validateRequiredFields` 导入随校验逻辑进 composable。**
   位置从组件换到 composable，仍然未使用，warning 总数不变（满足验收 3）。
   （接线时发现模板 127 行 AIPreview 直接绑定 `:canvas="store.canvasStyleData"`，为保持模板零改动，composable 额外导出 `store`，导出键共 25 个。）
7. **单测只覆盖 utils 4 个函数，≥6 例。**
   `normalizeComponent`（字段补全/events 数组归零/linkage 默认值/style 默认 rotate+opacity）、`buildEnhancedPrompt`（含/无地图组件两个分支、约束行内插值）、`calculateAvailableSpace`（空画布与占用计算）、`fetchGeneratedComponents`（首次成功、失败后重试成功且回调时序、超限抛最后错误、非 ok 响应抛错）。mock `global.fetch` 与 `generateID`。

## Compatibility

- 对外契约零变化：`<AIGenerator />` 用法、AIPreview props/事件、store 交互全部不变，无迁移窗口。
- `fetchWithRetry` 是组件内局部函数，从未被外部引用，改名不构成 BREAKING。

## Regression Scope

- `npm run test:unit` 全部 112 存量用例 + 新增 aiGeneration ≥6 例。
- `npm run lint:check`（warning ≤84）、`npm run build`。
- 浏览器走查（验收 5 的可实测路径）：打开对话框、空输入提示、取消回 input、后端不可达时重试文案与错误提示、Toolbar AI 入口按钮。
- 预览/入库路径：由 store 存量测试 + 单测佐证，不实测浏览器。

## Rollback

单次提交序列，拆分与测试一次落地；回退 = revert 该提交序列。无数据库、无外部状态，无需备份步骤。

## Risks / Trade-offs

- [重试文案时序错位] → onRetry 在退避 sleep 前调用，单测断言回调先于第二次 fetch 发生。
- [Pinia active 实例时序] → composable 只在组件 setup 内被调用（AIGenerator.vue 接线处），`useMainStore()` 调用时机与拆分前完全相同；store 随 25 键导出仅供模板绑定（决策 6 补记），不单独导出裸 store。
- [模板绑定名漏导出] → 决策 5 的 24 个键清单作为接线任务的核对表，build 通过 + 浏览器走查兜底。
- [warning 计数漂移] → 搬移时不增删任何 console/未使用导入；lint:check 数字对账 84。
- 取舍：composable 内保留 ElMessage 副作用，纯度低于 utils——换取编排层不引入消息事件回调的额外接口。

## Open Questions

无。
