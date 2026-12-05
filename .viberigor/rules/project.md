# visual-drag-demo 工程规则

## 编码准则

这四条准则针对 AI 编码时最常见的问题：没弄清就动手、做得比要求的多、顺手改了不相干的代码、没验证就说完成。它们偏向稳妥而不是速度，改一个错别字这类小事按常识处理即可。

### 1. 先弄清，再动手

- 把你的假设说出来。拿不准的地方直接问，不要自己选一个默默往下做。
- 需求有多种理解时，把几种理解都列出来，让用户选。
- 发现有更简单的做法，或者觉得要求本身有问题，说出来。
- 看不懂的地方先停下，指出具体哪里不明白。

### 2. 只做需要的

- 只实现被要求的功能，不加没人要的功能、配置项和扩展点。
- 只用一次的代码不抽象。
- 不为不可能发生的情况写错误处理。
- 写完回头看：如果能用明显更少的代码做到同样的事，就改短。判断标准是一位资深工程师会不会觉得它绕。

### 3. 改动要小而准

- 只碰完成任务必须改的地方。旁边的代码、注释和格式即使不合你的习惯也不动。
- 沿用文件里现有的写法。
- 没坏的东西不重构。看到无关的死代码，告诉用户，不要顺手删。
- 自己的改动造成的多余导入、变量和函数要清理干净；改动之前就存在的不清理，除非用户要求。
- 检查方法：每一行改动都能说出它对应需求里的哪一点。

### 4. 用可验证的目标驱动

- 动手前把任务换成能验证的目标：“加校验”换成“先写非法输入的测试，再让它们通过”；“修 Bug”换成“先写能复现的测试，再让它通过”；“重构”换成“改动前后测试都通过”。
- 多步任务先列出每一步和它的验证方式，再逐步执行。
- 验证通过了才算完成。目标写得含糊（“让它能用”）时，先把它问清楚。

这些准则起作用的表现是：改动里不相干的内容变少，因为做复杂了而返工的次数变少，问题在动手前被问出来而不是出错后才暴露。

---

## visual-drag-demo 全局约束

- 项目：Vue 3 + Vite 5 + Pinia 低代码可视化拖拽编辑器，含独立 `ai-backend/`（Express，端口 3001，对接 Anthropic / OpenAI 兼容协议）；前端 dev server 将 `/api` 代理到 3001。
- 架构以源码为准：`src/store/index.js`（Pinia 状态）、`src/utils/history/`（历史命令）、`src/custom-component/`（组件注册）、`src/components/Editor/`（编辑器组件）。
- UI 文案、代码注释、toast 均使用中文；代码风格 4 空格缩进、单引号、无分号、多行尾逗号（eslint 强制）。
- 样式使用 SCSS，全局自动注入 `@/styles/variable.scss`；样式规则由 `lint:style` 检查。
- 优先复用现有逻辑，不过度抽象；只修改任务相关内容。

### 架构约束

模块边界、接口契约与数据流以 [架构文档](../artifacts/project/architecture/architecture.md) 为准，重要决策见其 `decisions/` 下的 ADR。改代码前必须遵守的硬约束：

- `src/utils/history/**` 与 store 的运行时循环引用是**有意保留**（动态 import 避开加载期循环），不要顺手改成静态 import，也不要在命令模块顶层使用 store（ADR-0001）。
- AI 返回文本必须走三段校验管线（jsonRepair → validateComponentData → schema 裁剪），任何一段失败整批拒绝；ai-backend 复用前端校验工具是有意的，不要在服务端另写一份（ADR-0003）。
- 画布持久化文档 `{ version: 1, components, canvasStyle }` 改结构必须升版本并补 `migrateCanvasDocument` 分支；迁移期旧键 `canvasData`/`canvasStyle` 不能删（ADR-0002）。
- 新增组件类型需同时登记：component-list.js、schema 白名单（21 种）、左侧列表分组。
- 破坏这些约束的重构属 L3+ 任务，按工程流程走方案与评审。

## 工程流程与恢复入口

已接入工程流程。开始工作前先读执行记录 `.viberigor/state/workflow-state.md`，核对未完成步骤的实际状态，再从那里继续。

- 工程流程：`.viberigor/workflow/engineering.md`（前置阶段 + 任务流程）
- 项目版 Engine：`.viberigor/workflow/engine.md`（能力对应哪个 Skill 查它）
- 项目资料：`.viberigor/artifacts/project/`——概况 `context/overview.md`、测试基线 `context/baseline.md`、架构 `architecture/architecture.md`、术语表 `architecture/domain-model.md`、ADR `architecture/decisions/`
- 需求产物：`.viberigor/changes/<需求名>/`（第一个 L2 及以上需求建立时创建）；正式规格 `.viberigor/specs/`
- 其余文件的索引：`.viberigor/README.md`

## 规则维护

- 沉淀新规则时，AI 提出内容、适用范围、三层落位与验证方式，经人审核确认后写入。
- 反复违反的 L3 规则评估提升到 L2 或 L1，L2 中能机械判定的评估提升到 L1。提升、迁移及原条目调整均提交审核。
- 一条规范只保留一份权威正文。其他位置以索引或链接引用。
- L2、L3 规则尽量配上验证方式，完成任务时报告实际执行的命令与结果。
- 每季度回顾规则，关注无人违反、已失效、重复或已被工具覆盖的条目。AI 提出保留、修订、提升或删除建议及依据，所有变动均经人审核确认后执行。

## 目录索引

本项目的 Agent 没有按路径自动加载规则的能力，修改、分析、设计或审查代码前，按计划涉及的文件路径匹配下表，读取全部命中的规则文件；父子目录同时命中时都读；新增文件按计划落点匹配，移动文件按源和目标两个路径匹配；任务范围扩大时先补读，再继续。

| 适用路径 | 规则文件 |
|---|---|
| `src/store/**`、`src/utils/history/**` | `.viberigor/rules/scopes/store-history.md` |
| `src/custom-component/**` | `.viberigor/rules/scopes/custom-component.md` |
| `src/utils/**`（不含 history） | `.viberigor/rules/scopes/utils.md` |
| `ai-backend/**` | `.viberigor/rules/scopes/ai-backend.md` |

## 专题索引

| 任务条件 | 专题文件 / Skill | 读取时机 |
|---|---|---|
| 提交、分支、PR、合并、版本 | `.viberigor/rules/topics/git-workflow.md`（通用做法按 `vr-git-workflow-and-versioning`） | 提交、合并前 |
| 界面、组件、交互、状态、布局 | `.viberigor/rules/topics/frontend.md`（通用做法按 `vr-frontend-ui-engineering`） | 界面改动的设计与修改前 |
| 代码简化 | 按 `vr-code-simplification` 执行 | 代码任务的设计阶段 |
| 对外接口、跨模块契约 | 按 `vr-api-and-interface-design` 执行 | 接口、契约改动前 |

## 验证

| 改了 | 跑 | 检查状态（已接入必经入口／只能手工运行／待接入） |
|---|---|---|
| `src/utils/**` 或 `src/store/**` | `npm run test:unit` + 相关 smoke（`test:geometry` / `test:mouse-delta` / `test:persistence` / `test:retry` / `test:gis-source` / `test:ai-validation`） | 已接入 pre-commit 与 CI（smoke 在 CI） |
| 组件 / 样式 | `npm run lint:style` | 已接入 CI；本地只能手工运行 |
| `src/**`、`ai-backend/**`（提交时） | pre-commit：`lint:check` + `test:unit`；commit-msg：`scripts/verify-commit.js` | 已接入 husky 必经入口 |
| 任何提交推送后 | GitHub Actions `.github/workflows/ci.yml`：lint + stylelint + 单测 + build + 全部 smoke | 已接入，合并前须 CI 绿灯 |
| 构建产物 | `npm run build` | 只能手工运行 |

- 基线（2026-12-04，详见 `.viberigor/artifacts/project/context/baseline.md`）：单测 10 文件 91 passed / 1 todo；eslint 0 error / 88 warning（warning 存量不阻断，不得新增 error）；build 通过（主 chunk > 500 kB 警告，性能优化阶段处理，非阻断）；7 项 smoke 全部通过。
- 说「做完」前报实际跑过的命令和结果；没跑或跑不了要说明原因。

## 安全与授权

- 不做发布流程；`npm run build` 产物仅本地验证用。
- 推送、开 PR、合并、部署、改线上数据：每次都要发起人在当前会话里明确同意。

## 审查

对照需求查正确性，跳过风格；按影响排序；不要为了过审查加抽象。
