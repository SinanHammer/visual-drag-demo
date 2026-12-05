# Tasks

## 1. utils 纯函数层

- [x] 1.1 新建 `src/utils/aiGeneration.js`，落 5 个纯函数
  - Files: src/utils/aiGeneration.js（新建）
  - Steps: 从 AIGenerator.vue 原样搬移 `calculateAvailableSpace`、`buildEnhancedPrompt`、`normalizeComponent`；`buildCanvasContext` 参数化为 `(canvas, components)`；`fetchWithRetry` 改名 `fetchGeneratedComponents(prompt, { maxRetries = 2, onRetry } = {})`，retryCount/loadingText 两条赋值逐字移入 `onRetry(attempt)` 回调，调用时机在退避 sleep 之前；`console.warn` 留在 utils
  - Verify: `npx vitest run src/utils/__tests__/aiGeneration.spec.js` 通过（依赖 1.2 的用例）
  - Depends on: 无
- [x] 1.2 新增 aiGeneration 单测 ≥6 例
  - Files: src/utils/__tests__/aiGeneration.spec.js（新建）
  - Steps: 先写用例（TDD）；mock `global.fetch` 与 `@/utils/generateID`；覆盖 normalizeComponent 字段补全/events 数组归零/linkage 默认/style 默认 rotate+opacity，buildEnhancedPrompt 含/无地图两分支与插值，calculateAvailableSpace 空画布与占用计算，fetchGeneratedComponents 首次成功/重试成功且回调先于第二次 fetch/超限抛最后错误/非 ok 抛错
  - Verify: `npm run test:unit` 全绿（112 存量 + 新增 ≥6 例）
  - Depends on: 1.1

## 2. composable 编排层

- [x] 2.1 新建 `src/composables/useAIGenerator.js`
  - Files: src/composables/useAIGenerator.js（新建）
  - Steps: 搬移全部 ref/computed 与编排函数（generate/regenerate/confirmInsert/confirmInsertDetailed/openDialog/handleCancel/getPreviewItemStyle）；内部调用 `useMainStore()`，store 读取（canvasStyleData/componentData）传参给 utils 纯函数；`validateRequiredFields` 未使用导入随迁保留；按 design 决策 5 的 24 键清单组织返回对象（PREVIEW_MAX_WIDTH 不导出）
  - Verify: `npm run lint:check` 对该文件 0 error；文件 <300 行
  - Depends on: 1.1

## 3. 组件接线

- [x] 3.1 AIGenerator.vue 瘦身为接线层
  - Files: src/components/AIGenerator.vue
  - Steps: script 段替换为 `const { ...24 键... } = useAIGenerator()` 解构，模板与样式零改动；逐键核对模板绑定名
  - Verify: `npm run build` 通过；`npm run test:unit` 全绿；AIGenerator.vue <300 行
  - Depends on: 2.1

## 4. 集成检查与交付

- [x] 4.1 全量验证与浏览器走查
  - Files: .viberigor/changes/split-ai-generator/verification.md（新建）
  - Steps: 跑全量 lint:check（0 error、warning ≤84 对账）/test:unit/build；dev server 起浏览器走查：打开对话框、空输入提示、取消回 input、后端不可达重试文案与错误提示、Toolbar AI 入口按钮；结果按验证记录模板落 verification.md
  - Verify: 验收 1–6 逐条核对并在 verification.md 记录证据
  - Depends on: 3.1
- [x] 4.2 architecture.md 更新 AI 链路数据流与 composables 行
  - Files: .viberigor/artifacts/project/architecture/architecture.md
  - Steps: 补 aiGeneration.js / useAIGenerator.js 模块条目与 AI 链路数据流描述
  - Verify: 文档与代码现状一致
  - Depends on: 4.1
