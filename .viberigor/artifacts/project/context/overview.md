# 项目概况

每条信息标明来源；没有验证过的放进最后一节，不混在前面。

## 项目是什么

低代码可视化拖拽编辑器：用户从左侧组件库拖拽组件到画布，配置属性/动画/事件，可调用 AI 生成组件组合，支持撤销/重做、预览、截图导出和画布保存恢复。单人使用的 Web 应用，无账号体系。（依据：src/views/Home.vue、src/components/Toolbar.vue、README.md）

## 技术栈

| 类别 | 使用的技术与版本 | 依据（文件或命令） |
|---|---|---|
| 框架 | Vue ^3.4.0 + Pinia ^2.1.7 + vue-router ^4.2.5，UI 用 element-plus ^2.4.4 | package.json:24-56 |
| 构建 | Vite ^5.0.10（dev server 代理 /api → 3001）；vue-cli 时代的 babel.config.js、vue.config.js 已于 2026-12-04 确认死配置并删除 | package.json、vite.config.js:35-39 |
| 测试 | vitest ^3.2.7（单元）+ 7 个 node smoke 脚本 | package.json:6-23 |
| Lint | eslint ^10.16.0（flat config）+ stylelint ^18.1.0 + husky ^9.1.7 | eslint.config.js、.husky/、package.json |
| 数据处理 | immer ^11.1.4（快照 patch）、lodash-es、mathjs、nanoid、mitt | package.json |
| 可视化/组件 | echarts ^5.4.1 + vue-echarts、html-to-image（截图）、ace-builds（代码编辑器）、sass | package.json |

## 目录与代码地图

| 路径 | 职责 | 入口或关键文件 |
|---|---|---|
| `src/main.js` | 应用入口：挂 Pinia/router/ElementPlus，注册自定义组件 | `registerComponents(app)` |
| `src/store/index.js` | Pinia 唯一状态入口（787 行）：componentData、canvasStyleData、curComponent 及全部操作 | `useMainStore`；顶部 import SnapshotCommand（:17） |
| `src/utils/history/` | 撤销/重做命令模式：BaseCommand、HistoryManager（undo/redo 栈 + immer patches + 500ms 合并窗口）、SnapshotManager、commands/（Move/Resize/Rotate/Add/Delete/Style/Layer/Group/Composite/Snapshot） | `commands/index.js` |
| `src/custom-component/` | 组件库：component-list.js（组件清单/默认数据，463 行）+ 组件子目录（VText/VChart/VTable/VButton/VCarousel 等）+ gis/（VMap、VHeatmap、VFlowMap、VAdminMap、VTimeline）+ common/ + svgs/ | `index.js`（注册）、`component-list.js` |
| `src/components/Editor/` | 画布：index.vue（Shape 循环渲染、框选）、Shape.vue（拖拽，用 composables/useDragState.js）、ComponentWrapper、MarkLine、Area、ContextMenu、Grid、AceEditor、Preview | `index.vue` |
| `src/components/` | 编辑器周边组件：ComponentList（左侧列表）、Toolbar、AIGenerator、AIPreview、CanvasAttr、EventList、AnimationList 等 | Toolbar.vue 挂 AIGenerator（:5,154） |
| `src/utils/` | 工具：jsonRepair、componentValidator、aiComponentValidation、canvasPersistence、geometry、apiRetry、shortcutKey、style、gis/（chinaGeoJSON、coordinateSystem、geoJsonParser、gisDataSource） | — |
| `src/schemas/component.schema.js` | 组件/画布 schema 校验与裁剪 | validateComponent / validateCanvas / validateComponentData / validateCanvasDocument / validateAndClamp / safeParse（:37-263） |
| `src/composables/` | useDragState.js（Shape 拖拽）；useSnapshot.js 仅定义、未见引用 | — |
| `src/styles/`、`src/types/`、`src/views/Home.vue` | 样式（variable.scss 全局注入）、TS 类型声明、主编辑页 | Home.vue |
| `ai-backend/` | 独立 Express 服务（单文件 server.js，约 300 行）：POST /api/generate、GET /api/health、/api/config | server.js（`npm start` → node server.js，端口 3001） |
| `scripts/` | 8 个 smoke/实验脚本 + verify-commit.js（commit-msg 校验） | package.json scripts |
| `experiments/` | GIS-05 搭建效率实验协议：README、results-manual、standard-pages/（5 个标准页面 JSON） | experiments/README.md |
| `dist/` | 本地构建产物（不发布） | — |

文档现状：无 `docs/` 目录；文档只有根级 README.md、agents.md、CLAUDE.md 和 experiments/ 下两份。

## 运行、构建与测试

| 目的 | 命令 | 实际运行结果 |
|---|---|---|
| 前端开发 | `npm run dev` | 本次未运行 |
| 前端构建 | `npm run build` | 本次未运行（CI 含此步骤） |
| AI 后端 | `cd ai-backend && npm start`（端口 3001） | 本次未运行 |
| 单元测试 | `npm run test:unit` | 2026-12-04：9 个测试文件 85 passed / 1 todo（pre-commit 实跑） |
| ESLint | `npm run lint:check` | 2026-12-04：0 error / 88 warning（pre-commit 实跑） |
| Stylelint | `npm run lint:style` | 本次未运行（CI 含） |
| Smoke | `npm run test:geometry` / `test:mouse-delta` / `test:persistence` / `test:retry` / `test:gis-source` / `test:ai-validation` / `test:efficiency` | test:unit 等由 pre-commit/CI 覆盖；smoke 本次未逐个运行（CI 含） |
| 提交校验 | pre-commit（lint:check + test:unit）、commit-msg（scripts/verify-commit.js） | 2026-12-04 两次提交均通过 |

## 核心业务链路

1. **拖拽添加组件**：ComponentList.vue `handleDragStart`（:91-96，dataTransfer 写 index）→ Home.vue `.content` `@drop="handleDrop"`（:121-139，deepCopy、按画布坐标算 top/left、generateID、缩放尺寸）→ store `addComponent`（store/index.js :251-259，内部 `recordSnapshot` 产生 immer patch 快照）→ Editor/index.vue `<component :is>` 渲染。
2. **撤销/重做**：store `recordSnapshot`（:182-197）把变更通过 immer `produceWithPatches` 包成 SnapshotCommand 压栈（HistoryManager，500ms 合并窗口）→ `store.undo/redo`（:199-235）执行 command.undo()/redo() → 快捷键（shortcutKey.js:153,161）与 Toolbar.vue:233,237 触发；DeleteCommand 另在 shortcutKey.js:75-80 使用。
3. **AI 生成组件**：AIGenerator.vue `generate()`（:339-423）：buildCanvasContext + buildEnhancedPrompt（:213-254）→ fetchWithRetry POST `/api/generate`（vite 代理到 3001）→ ai-backend/server.js `withRetry` + `generateContent`（@anthropic-ai/sdk 或 OpenAI 兼容 fetch，:164-220）→ 返回文本 → `parseAndValidateComponents`（src/utils/aiComponentValidation.js :13-40：intelligentJSONExtract（jsonRepair.js）→ validateComponentData）→ 前端 normalizeComponent + validateComponent + validateAndClamp（AIGenerator.vue :365-379，schema 校验）→ 预览 → `confirmInsert` 逐个 `store.addComponent`（:432-438）。
4. **画布持久化**：Toolbar.vue `save()`（:297-325）：`validateCanvasDocument` → `serializeCanvasDocument`（canvasPersistence.js，v1 版本化文档）写 localStorage `canvasDocument`，兼容写旧键 `canvasData`/`canvasStyle` → Home.vue `restore()`（onMounted :112-119）：优先 canvasDocument + schema 校验，失败回退旧键。
5. **预览/截图**：Toolbar `preview()`（:291-295）设 editMode='preview' → Editor/Preview.vue：deepCopy 组件数据 + ComponentWrapper 渲染 + 缩放；`html-to-image` toPng 截图（Preview.vue:36,63）。

## 外部依赖

- LLM API：@anthropic-ai/sdk，或 OpenAI 兼容 fetch（deepseek/qwen/zhipu）（ai-backend/server.js:164-220）。
- 环境变量（ai-backend/.env，参考 .env.example）：`AI_PROVIDER`、`AI_MODEL`、`AI_API_KEY`（或 `ANTHROPIC_API_KEY`）、`AI_BASE_URL`、`AI_MAX_TOKENS`、`AI_TEMPERATURE`、`PORT`（默认 3001）。
- 数据库/文件存储：无。地图服务：无第三方（GIS 组件基于 echarts + 本地 chinaGeoJSON.js，VMap/Component.vue:8-21）。
- 运行时依赖关系：前端 dev/preview 依赖 ai-backend 运行于 3001（仅 AI 生成功能用到）。

## 未验证事项

- `npm run build`、`npm run dev`、`npm run lint:style` 与各 smoke 脚本本次未实际运行（CI 配置存在，留测试基线阶段逐项验证）。
- `src/composables/useSnapshot.js` 未被引用，疑似死代码（仅静态扫描，待架构还原阶段确认）。
- 根目录遗留 `babel.config.js`、`vue.config.js` 是否仍被任何工具使用，未确认。（2026-12-04 更新：已确认无任何工具引用，两文件已删除）
- 历史文档：2026-12-02 工程化改造的记录提到过 `docs/engineering/`、`docs/rules/`、`docs/superpowers/`，但当前仓库已无 `docs/` 目录——这些文档在 GitHub 迁移（727ca05）前后被移除或未迁入，具体去向待用户确认。
