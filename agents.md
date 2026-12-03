# visual-drag-demo 工程规则体系

本文件是本仓库编码助手的唯一权威规则正文（Claude Code 的 CLAUDE.md 仅作为入口引用本文件）。

## 项目概况

Vue 3 + Vite 5 + Pinia 低代码可视化拖拽编辑器，含独立 `ai-backend/`（Express，端口 3001，对接 Anthropic / OpenAI 兼容协议）。前端 dev server 将 `/api` 代理到 3001。架构以源码为准：`src/store/index.js`（Pinia 状态）、`src/utils/history/`（历史命令）、`src/custom-component/`（组件注册）。

## 编码行为准则

1. 动手前说明重要假设；遇到会影响结果的歧义先澄清，不猜。
2. 采用满足需求的最小实现，优先复用现有逻辑，不过度抽象。
3. 只修改任务相关内容；清理本次改动产生的无用代码，不夹带无关重构。
4. 提前定义可验证的完成条件，执行对应检查并如实报告结果；只把实际运行过的检查报告为已运行。

## Task Routing（每次任务先分级）

- 约束等级 Level = max(复杂度, 风险)，先定级再选流程：
  - L0 微小修改：直接改 + 基础验证。
  - L1 局部功能/Bug：专项 skill（systematic-debugging / incremental-implementation）+ 局部测试 + 提交。
  - L2 独立功能：OpenSpec 变更提案（openspec-propose）→ writing-plans → TDD → requesting-code-review。
  - L3 跨模块/涉及公共接口：影响分析（api-and-interface-design）→ 方案经用户确认 → 分阶段验证。
  - L4 系统级改造/迁移：完整技术方案 + deprecation-and-migration + 回退计划，每阶段经用户确认。
- 需求不明确先 grill-me / grill-with-docs；方案探索用 brainstorming；避免简单任务过度工程化、复杂任务缺少约束。

## L1 工具检查（2026-12-02 实测状态）

| 检查 | 命令 | 状态 |
|---|---|---|
| ESLint | `npm run lint:check` | 可运行，通过（0 error / 88 warning，warning 存量不阻断） |
| Stylelint | `npm run lint:style` | 可运行，通过 |
| 单元测试 | `npm run test:unit`（vitest） | 可运行，通过（84 passed / 1 todo） |
| 构建 | `npm run build` | 通过；警告主 chunk > 500 kB（性能优化阶段处理，非阻断） |
| smoke 脚本 | `test:geometry` / `test:mouse-delta` / `test:persistence` / `test:retry` / `test:gis-source` / `test:ai-validation` | 可运行，通过 |
| pre-commit 钩子 | husky → `npm run pre-commit`（lint:check + test:unit） | 已激活（2026-12-02） |
| commit-msg 校验 | husky → `scripts/verify-commit.js` | 已激活（2026-12-02） |
| CI | GitHub Actions `.github/workflows/ci.yml`：lint + stylelint + 单测 + build + 全部 smoke | 已接入（2026-12-02），需首次推送后在 GitHub 确认绿灯 |

按改动范围选检查：改 `src/utils/**` 或 `src/store/**` → 至少 `test:unit` + 相关 smoke；改组件/样式 → `lint:style`；任何提交 → pre-commit 与 commit-msg 自动执行。

## 重点检查路径（L2）

| 范围 | 重点检查 |
|---|---|
| `src/store/**`、`src/utils/history/**` | 先读相关源码与 `test:unit` 用例，确认历史命令语义 |
| `src/custom-component/**` | 先读组件 `Component.vue` / `Attr.vue` 与默认值配置 |
| `src/utils/**`（不含 history） | 先读函数实现与调用方，确认兼容语义 |
| `ai-backend/**` | 先读服务端校验逻辑与 `src/schemas/component.schema.js` |

以上路径无独立规则文件，以源码与测试为准。

## 按需参考索引

按需参考不会自动加载，命中场景时须主动读取对应文件。

- 提交代码 / 开 PR / 合并前 → 本文件「Git 与发布」一节，并确认无新增退化。
- 涉及 AI 组件输出的解析与校验 → `ai-backend/` 源码 + [src/schemas/component.schema.js](src/schemas/component.schema.js)。
- 前端界面 / 组件 / 数据模型 → `src/components/Editor/`、`src/custom-component/`、`src/store/` 源码。
- 代码简化 / 重构审查 → `.claude/skills/vr-code-simplification/`，并核对既有测试与行为。
- 接入情况不明的历史问题 → 以源码、`git log` 为准，必要时向用户确认。

## Git 与发布

- 分支：`main` 为主分支，功能开发用 `feature/*` 分支，完成后经验证合并回 `main`；CI 未通过不合并。
- 提交格式：`type(scope?): 描述`，type ∈ feat/fix/docs/style/refactor/perf/test/build/ci/chore/release，描述 ≤ 50 字符（`scripts/verify-commit.js` 强制）。
- 不做发布流程；`npm run build` 产物仅本地验证用。

## 规则维护

- 发现可复用经验时，向用户提出拟写内容、适用范围、L1/L2/L3 落位和验证依据，经确认后落盘；验证过的根因与解法写入本文件新增章节（问题现象、根因、解法、验证结果、预防机制）。
- 分层路径：全局经验先收敛为目录规则（L2），可机械判定且确认要强制执行的再提升为工具检查（L1）；提升后同步修改旧条目和检查覆盖。
- 本文件是唯一权威正文；修改规则时同步更新本文件的重点检查路径和按需参考索引，不保留重复正文。

## Implementation 与验证交付

- 单任务闭环：确认测试基线 → 编写/补充测试 → 最小必要修改 → 新增测试 + 相关回归 → 通过后 commit。
- 验证失败即停止：修复或回退到已验证版本，不带着失败推进；不引入未经批准的功能退化；不得通过删除或跳过测试掩盖问题。
- 交付前用 `vr-code-review-and-quality` 审查：需求一致性、范围一致性（无夹带改动）、架构/接口/数据兼容性、测试充分性。
- 任务执行完成后，回复结尾输出「下一步可选」编号选项（2~4 项，首项为推荐）。

## 界面约定

- UI 文案、代码注释、toast 均使用中文；代码风格 4 空格缩进、单引号、无分号、多行尾逗号（eslint 强制）。
- 样式使用 SCSS，全局自动注入 `@/styles/variable.scss`；样式规则由 `lint:style` 检查。
- 有 UI 改动时在浏览器走通主路径（拖拽、属性配置、撤销重做、预览）再报告完成。
