# 架构

对现状的记录，以代码为准；缺少依据的历史原因标为"待确认"。值得做的重构只记为后续任务，不在本文展开。术语定义见 [domain-model.md](domain-model.md)。

## 技术栈与选型

| 选择 | 理由 | 考虑过的其他方案 |
|---|---|---|
| Vue 3 + Pinia（Options API 为主） | 现状；单 store 集中管理画布状态 | 待确认 |
| immer patches 做撤销/重做底座 | 变更以 patch 形式记录，命令可回放 | 见 [ADR-0001](decisions/0001-history-command-pattern.md) |
| localStorage 做画布持久化 | 单人使用、无后端存储需求 | 见 [ADR-0002](decisions/0002-canvas-document-v1.md) |
| 独立 Express 服务代理 LLM | API Key 不进前端包；复用前端校验工具 | 见 [ADR-0003](decisions/0003-ai-validation-pipeline.md) |
| vitest + smoke 脚本 + husky + CI 保护网 | 2026-12-02 工程化改造确立 | 见 [ADR-0004](decisions/0004-quality-gate.md) |

## 模块

| 模块 | 职责 | 依赖 | 对外提供 |
|---|---|---|---|
| `src/views/` + `src/components/`（UI 层） | 编辑器界面：画布（Editor/）、左侧列表、工具栏、AI 面板、属性面板 | store、custom-component、utils、composables | 视图与交互入口 |
| `src/store/`（2026-12-04 由 787 行单文件拆分，行为不变） | `index.js` 为 `useMainStore` facade（237 行，71 个导出键逐一不变）；8 个域模块显式传参组装：componentState（组件数组与选中态）、canvasState（画布/编辑模式/深色模式）、editorArea（区域选择/右键菜单）、history（undo/redo 双栈与 recordSnapshot 双形态）、componentActions（增删改/位置样式）、componentMeta（动画/事件/层级/锁定）、clipboard（复制粘贴剪切）、compose（组合/解组/批量删除）；全部文件 <300 行 | 域模块依赖 utils（deepCopy/toast/generateID/eventBus/style/decomposeComponent/$/swap）、custom-component/component-list（commonStyle/commonAttr）、utils/history（SnapshotCommand）；compose 内三处运行时动态 import（见 ADR-0001） | `useMainStore`：componentData、canvasStyleData、curComponent、undo/redo、图层、组合/拆分、动画/事件、锁定、复制粘贴 |
| `src/utils/history/` | 撤销/重做命令层：HistoryManager（双栈 + 500ms 合并窗口）、BaseCommand、10 余个命令类 | immer、store（**运行时动态 import**，见 ADR-0001） | 命令类与 undoStack/redoStack 操作 |
| `src/custom-component/` | 组件库：component-list.js（组件清单/默认数据）+ 组件目录（Component.vue + Attr.vue）+ gis/ + common/（useOnEvent 联动） | store（27 处）、utils/runAnimation、eventBus | 已注册组件、组件默认数据 |
| `src/utils/`（其余） | 纯函数与浏览器工具：jsonRepair、componentValidator、canvasPersistence、geometry、shortcutKey、events、style、gis/、aiGeneration（2026-12-04 拆分：画布上下文/prompt 增强/组件规范化/带重试的 /api/generate 调用，重试副作用经 onRetry 回调；normalizeComponent 2026-12-05 起不可变写入）、**sanitizeHtml（2026-12-05：DOMPurify 白名单净化，唯一信任边界，所有 v-html 渲染与富文本写回必经）** | 无 store 依赖（history 除外） | 可单测的纯函数 |
| `src/schemas/component.schema.js` | 组件/画布 schema 校验与数值裁剪 | 无 | validateComponent / validateCanvasDocument / validateAndClamp / safeParse |
| `src/composables/` | useDragState（Shape 拖拽状态）；useAIGenerator（2026-12-04 拆分：AI 对话框全部响应式状态与 generate/regenerate/confirm 编排，纯逻辑下沉 utils） | store、utils | 拖拽与 AI 生成的组合式函数 |
| `ai-backend/` | Express 服务（server.js 单文件）：LLM 代理与输出校验；2026-12-05 加固：请求体 1MB（413）、每 IP 60s/10 次限流（429）、LLM 调用超时（AI_TIMEOUT_MS，默认 60s）、错误二分（自有错误具体文案 / 内部错误通用文案不外泄） | @anthropic-ai/sdk、OpenAI 兼容 fetch（AbortSignal.timeout）、**前端 src/utils/aiComponentValidation.js（跨包复用）** | HTTP 接口（见接口契约） |
| `scripts/`、`experiments/` | smoke 脚本（含 backend-hardening）、体积门禁 check-bundle、commit-msg 校验、GIS 搭建效率实验协议 | node | 命令行工具 |

依赖方向：UI 层 → store → utils/history →（运行时）store；store → custom-component/component-list；utils（纯函数）不依赖 store；schemas 无依赖。

## 数据流

- **画布数据**：componentData 是唯一事实源，所有编辑操作经 store action（或命令）改写；渲染由 Editor/index.vue 的 `<component :is>` 响应式驱动。
- **持久化**：保存时 serializeCanvasDocument → localStorage `canvasDocument`（v1 文档，兼容双写旧键）；恢复在 Home.vue onMounted，优先 v1 文档 + schema 校验，失败回退旧键。
- **AI 链路**：AIGenerator.vue（模板接线）→ useAIGenerator（编排）→ utils/aiGeneration 纯函数：画布上下文 + 用户输入 → POST /api/generate → LLM 文本 → 后端 parseAndValidateComponents → 前端 intelligentJSONExtract（jsonRepair）→ validateComponentData → normalizeComponent + validateAndClamp → 预览 → 逐个 addComponent 入画布（走快照）。

## 实体与关系

- **画布（Canvas）** 持有 **组件（Component）** 的有序数组（componentData），并带画布样式（canvasStyleData：width/height/scale 等）。
- **组件** = `{ id, component(类型), label, icon, propValue, request, style, commonStyle, commonAttr{ animations, events, linkage, groupStyle, isLock, isHide } }`；类型必须在 21 种白名单内（component.schema.js:8-30）。
- **组合（Group）** 是一种特殊组件：`propValue` 为子组件数组，子组件相对坐标存 `groupStyle`；组合/拆分由 Compose/Decompose 命令经 immer patches 实现。
- **快照命令（Command）** 引用 immer patches 或回调 store action，存于 undoStack/redoStack。
- **动画（Animation）** 与 **事件（Event）** 挂在组件 commonAttr 上；联动（Linkage）按 eventBus 的 v-click/v-hover/gis:* 事件改组件 style。

## 接口契约

已被外部依赖、不能随意改动的接口：

1. **HTTP**（ai-backend/server.js，前端 AIGenerator.vue 依赖其字段）：
   - `POST /api/generate`：请求 `{ prompt }`；成功 `{ success: true, data: Component[] }`，失败 `{ success: false, error }`；2026-12-05 起附加约束：请求体 ≤1MB（超限 413）、每 IP 60 秒 10 次（超限 429）、LLM 调用超时默认 60s（AI_TIMEOUT_MS 可覆盖）、error 字段二分——自有错误（缺 prompt、校验失败、限流）回传具体文案，内部错误（网络/超时/上游异常）回传通用文案「生成失败，请稍后重试」且不含内部细节与密钥。
   - `GET /api/health`：`{ status:'ok', config:{ provider, model, hasApiKey } }`。
   - `GET /api/config`：`{ provider, model, maxTokens, temperature, baseUrl }`。
2. **localStorage**：`canvasDocument`（v1：`{ version, components, canvasStyle }`）、迁移期双写旧键 `canvasData`/`canvasStyle`、`isDarkMode`。
3. **组件数据 schema**：21 种类型白名单 + 必填字段 + 数值范围；新增组件类型需同时登记 component-list.js、schema 白名单和左侧列表分组。
4. **custom-component 组件约定**：每组件目录含 Component.vue（props：propValue、element，可选 request、linkage，由 ComponentWrapper 统一传入）与 Attr.vue（直接改 store 的 curComponent.propValue）。
5. **eventBus 事件名**：`v-click`、`v-hover`、`gis:region-click`、`gis:point-click`（联动系统依赖）。
6. **快捷键**：Ctrl+Z/Y/S/P/E/C/X/V/G/B/D/L/U、Delete（shortcutKey.js:29-54）。

与接口设计原则不一致、暂保留的现状（改动需评估契约影响）：undo/redo 存在命令栈与 legacyUndo/Redo 两条路径；HTTP 响应无统一错误码（仅 success/error 文本）；localStorage 迁移期双写。（store 状态 `isInEdiotr` 拼写错误已于 2026-12-04 改正为 `isInEditor`）

## 工程约定

目录结构、验证命令、代码风格、Git 规范以 [.viberigor/rules/project.md](../../../rules/project.md) 为权威正文；本文不重复。

## 测试策略

| 层 | 覆盖 | 运行方式 |
|---|---|---|
| 单元（vitest，13 个文件 134 用例 + 1 todo） | utils 纯函数（jsonRepair、componentValidator、canvasPersistence、apiRetry、geometry、aiComponentValidation、aiGeneration、sanitizeHtml）、store 操作、history 命令、组件注册 | `npm run test:unit`，pre-commit 必跑 |
| smoke（node 脚本） | geometry、mouse-delta、persistence、retry、gis-source、ai-validation、efficiency、backend-hardening | `npm run test:*`，CI 必跑 |
| 静态 | eslint（0 error 门禁）、stylelint | pre-commit / CI |
| 构建产物 | check-bundle（主 chunk <300kB 门禁） | `npm run check:bundle`，build 后 CI 必跑 |
| 人工 | UI 交互主路径（拖拽、属性配置、撤销重做、预览、AI 生成） | 浏览器走查 |

## 兼容约束与已确认的决策

- 必须保持：`/api/generate` 请求响应字段；`canvasDocument` v1 文档格式与旧键回退读取；组件 schema 必填字段与白名单（存量画布数据兼容）；AI 输出契约字段（SYSTEM_PROMPT 与前端 normalizeComponent 对应）。
- 已确认决策：[ADR-0001](decisions/0001-history-command-pattern.md)、[ADR-0002](decisions/0002-canvas-document-v1.md)、[ADR-0003](decisions/0003-ai-validation-pipeline.md)、[ADR-0004](decisions/0004-quality-gate.md)。
- 遗留问题（记为后续任务，不在前置阶段处理）：`src/composables/useSnapshot.js` 疑似死代码、82 个 eslint warning 存量。（store 拆分与 legacyUndo/Redo 双路径已于 2026-12-04 完成/删除；`isInEdiotr` 拼写已于 2026-12-04 改正；根目录 babel.config.js/vue.config.js 已确认为 vue-cli 时代死配置并于 2026-12-04 删除；主 chunk 分包 1028.86 kB→11.09 kB 与 ai-backend 加固、ai-backend/.env 出库已于 2026-12-05 完成，见 issues.md 新增 3 条走查发现）
