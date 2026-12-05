# 工程工作流执行记录

每次开始工作先读本文件。每步开始前把状态改为“进行中”，结束后立即写结果。新的执行段追加在后面，保留以前的记录。

## 当前摘要

- 项目类型（新项目／历史项目）与目标 Agent：历史项目；Qoder（入口 `agents.md`）与 Claude Code（入口 `CLAUDE.md`）
- 活跃执行段：执行段 9（升级 0.3.0 → 0.5.0，改动待用户检查提交）；执行段 6/7/8 已完成
- 分支：`main`
- 当前阶段与步骤：stage3-perf-security 已全部完成并归档（变更关闭）；无进行中的需求
- 当前需求及其目录：无活跃需求；stage3-perf-security 已归档至 `.viberigor/changes/archive/2026-12-05-stage3-perf-security/`
- 本任务起点提交与最近一次提交：stage3 起点 3ee871a；最近提交 6ab1dec（README 重写）
- 阻塞与所需输入：升级改动未提交（升级不做本地提交），待用户检查后自行提交
- 下一动作：用户提交升级改动；之后回到任务流程阶段 1 接下一个任务
- 最后更新时间：2026-12-05

## 安装结果

| Skill | 结果（已安装／缺失） | 是否已实测 | 备注 |
|---|---|---|---|
| vr-accessibility-engineering | 已安装 | 待验证 | |
| vr-api-and-interface-design | 已安装 | 待验证 | |
| vr-brainstorming | 已安装 | 待验证 | 用户级同名 Skill `brainstorming`（去 vr- 前缀同名）已列给用户，建议停用或卸载 |
| vr-browser-testing-with-devtools | 已安装 | 待验证 | 依赖 chrome-devtools MCP；Qoder 内置浏览器可用 |
| vr-ci-cd-and-automation | 已安装 | 待验证 | |
| vr-code-review-and-quality | 已安装 | 待验证 | |
| vr-code-simplification | 已安装 | 待验证 | |
| vr-codebase-design | 已安装 | 待验证 | |
| vr-context-engineering | 已安装 | 待验证 | |
| vr-deprecation-and-migration | 已安装 | 待验证 | |
| vr-documentation-and-adrs | 已安装 | 待验证 | |
| vr-domain-modeling | 已安装 | 待验证 | |
| vr-doubt-driven-development | 已安装 | 待验证 | |
| vr-frontend-ui-engineering | 已安装 | 待验证 | |
| vr-git-workflow-and-versioning | 已安装 | 待验证 | |
| vr-grilling | 已安装 | 待验证 | |
| vr-idea-refine | 已安装 | 待验证 | |
| vr-improve-codebase-architecture | 已安装 | 待验证 | |
| vr-incremental-implementation | 已安装 | 待验证 | |
| vr-onboard | 已安装 | 已实测 | 本次接入按它执行 |
| vr-performance-optimization | 已安装 | 待验证 | |
| vr-planning-and-task-breakdown | 已安装 | 待验证 | |
| vr-receiving-code-review | 已安装 | 待验证 | |
| vr-requesting-code-review | 已安装 | 待验证 | |
| vr-rule-system | 已安装 | 已实测 | 本次接入按它建设规则体系 |
| vr-security-and-hardening | 已安装 | 待验证 | |
| vr-shipping-and-launch | 已安装 | 待验证 | |
| vr-source-driven-development | 已安装 | 待验证 | |
| vr-spec-archive | 已安装 | 待验证 | |
| vr-spec-explore | 已安装 | 待验证 | |
| vr-spec-propose | 已安装 | 待验证 | |
| vr-spec-sync | 已安装 | 待验证 | |
| vr-spec-verify | 已安装 | 待验证 | |
| vr-systematic-debugging | 已安装 | 待验证 | |
| vr-test-driven-development | 已安装 | 待验证 | |
| vr-verification-before-completion | 已安装 | 待验证 | |
| vr-issue-capture | 已安装 | 待验证 | 0.3.0 新增；问题清单 `.viberigor/issues.md` 首次记录时创建 |
| vr-workflow-setup | 已安装 | 已实测 | 本次接入按它配置工作流 |

安装方式：Skills CLI 从 `.claude/skills` 迁移/重装到 `.qoder/skills`（提交 372dbff，skills-lock.json 已更新），完整性与 `skills-lock.json` 哈希一致。之后在流程里第一次实际用到某个 Skill 时，把“待验证”改为已实测。

## 执行段 1（接入）

- 类型（接入／升级／前置阶段／首版建设／任务）：接入
- 目标与范围：为 visual-drag-demo 完整接入 VibeRigor 工程体系（安装核对 → 配置工作流 → 建设规则 → 写入口并验收）
- 关联需求或任务编号、需求目录：无
- 任务等级（L0–L4）：不适用（体系配置）
- 开始时间：2026-12-04
- 结束时间：2026-12-04

### 步骤表

一步等于一个阶段。状态用：待执行、进行中、已完成、阻塞、待确认、已跳过。重试沿用原步骤 ID。阶段 4 内部的任务进度看需求目录的 `tasks.md`。

| 步骤 ID | 阶段 | 动作与完成条件 | 所用 Skill | 状态 | 产物与验证证据 | 下一动作 |
|---|---|---|---|---|---|---|
| S1-1 | 安装核对 | 环境检查（Git、Node ≥22）与 37 个 vr-* Skill 安装核对 | vr-onboard | 已完成 | Git ✓、Node v22.23.3 ✓；`.qoder/skills/` 下 37 个 Skill 齐全，`skills-lock.json` 一致；缺口：无；同名提醒：用户级 `brainstorming` | 进入 S1-2 |
| S1-2 | 配置工作流 | 历史项目前置阶段 + 任务流程写入 engineering.md；项目版 Engine、模板、README 索引 | vr-workflow-setup | 已完成 | `.viberigor/workflow/engineering.md`、`engine.md`、`templates/`×5、`.viberigor/README.md`；文中引用均为项目内已存在文件 | 进入 S1-3 |
| S1-3 | 建设规则 | 迁移 agents.md 规则正文到三层规则体系（经用户确认：迁移到新体系） | vr-rule-system | 已完成 | `.viberigor/rules/project.md`、`scopes/`×4（store-history、custom-component、utils、ai-backend）、`topics/`×2（git-workflow、frontend）；验证命令均实际存在于 package.json | 进入 S1-4 |
| S1-4 | 写入口并验收 | 受管区块写入 agents.md 与 CLAUDE.md；record + stamp + verify；汇报 | vr-onboard | 已完成 | agents.md、CLAUDE.md 瘦身为入口 + 受管区块；`manifest.mjs verify` 全部 ok，version step=none | 执行段关闭 |

### 事件历史

- 2026-12-04 `S1-1`：用户决定——未提交改动先提交（已提交 372dbff）；两个入口都写受管区块；agents.md 规则迁移到新体系。
- 2026-12-04 `S1-2`：工作流配置完成，产物写入 `.viberigor/workflow/`。
- 2026-12-04 `S1-3`：规则体系建成，agents.md 正文迁入 `.viberigor/rules/`，agents.md 瘦身为入口。
- 2026-12-04 `S1-4`：入口受管区块写入，manifest 登记 + 版本戳 + 核对通过。
- 2026-12-04 `S1-4`：接入产物经用户确认提交为 dc6a581（pre-commit 通过：eslint 0 error / 88 warning，单测 85 passed / 1 todo）。

### 本次交付

- 已交付范围与证据：工程体系配置完成——工作流、项目版 Engine、模板、三层规则、双入口受管区块、manifest（含哈希与版本）。接入本身不改业务代码。提交 dc6a581。
- 剩余事项：用户级同名 Skill `brainstorming` 建议停用或卸载；各 Skill 的“已实测”标记待流程中首次使用时更新；单测基线数字待更新（文档记 84，实测 85）。
- 下次从哪里开始：前置阶段（执行段 2）。

## 执行段 2（前置阶段）

- 类型（接入／升级／前置阶段／首版建设／任务）：前置阶段（历史项目，只做一次）
- 目标与范围：代码库扫描 → 架构还原 → 测试基线 → 收尾更新受管文件；不改业务代码
- 关联需求或任务编号、需求目录：无
- 任务等级（L0–L4）：不适用
- 开始时间：2026-12-04
- 结束时间：2026-12-04

### 步骤表

| 步骤 ID | 阶段 | 动作与完成条件 | 所用 Skill | 状态 | 产物与验证证据 | 下一动作 |
|---|---|---|---|---|---|---|
| S2-1 | 代码库扫描 | 沿真实代码还原行为与调用链，产出项目概况，过门禁：能定位核心功能、讲清主链路、给出构建和测试命令 | 主执行者（反方检查按需） | 已完成 | `.viberigor/artifacts/project/context/overview.md`（Explore agent 扫描 + 模板落稿）；test:unit 85 passed / 1 todo、lint:check 0 error / 88 warning 为本次实跑证据；5 条主链路均有文件+行号证据 | 阶段小结待用户确认 |
| S2-2 | 架构还原 | 按代码实际结构写架构与术语表，过门禁：任何修改都能找到对应模块边界和契约 | 主执行者 | 已完成 | `architecture/architecture.md`、`architecture/domain-model.md`、`architecture/decisions/`×4 ADR（历史命令模式、画布文档 v1、AI 校验管线、质量门禁）；CI/husky/跨包引用等关键证据已实际核实 | 阶段小结待用户确认 |
| S2-3 | 测试基线 | 执行全部检查并记录，缺保护的模块补特征测试，过门禁：失败可区分新增与历史遗留 | 主执行者 | 已完成 | `context/baseline.md`：build/lint/stylelint/单测/7 smoke/CI 全部实跑通过；新增 `transform.spec.js` 6 例特征测试（组合样式、旋转包围盒、缩放快照分支）；已知失败 3 项记录在案 | 阶段小结待用户确认 |
| S2-收尾 | 收尾 | 经用户同意后更新规则、流程命令表、README 索引并重新登记哈希 | vr-onboard | 已完成 | project.md（架构约束、项目资料路径、基线数字）、engineering.md（命令表填实）、README.md（产物索引）更新；record 3 项 + verify 全部 ok | 执行段关闭 |

### 事件历史

- 2026-12-04 `S2-1`：用户确认开始前置阶段；执行段 2 登记，S2-1 进行中。
- 2026-12-04 `S2-1`：概况产出并经用户确认，提交 b94e4c8。
- 2026-12-04 `S2-2`：架构还原完成；store↔history 运行时循环、双写迁移、跨包校验引用等关键事实经实际核实（ci.yml、.husky/、server.js:4）。
- 2026-12-04 `S2-3`：全部检查实跑通过（build、lint:check、lint:style、单测、7 项 smoke）；补特征测试 transform.spec.js（发现并按实际行为修正了缩放快照分支 lastScale 的取值位置）。
- 2026-12-04 `S2-3`：阶段 3 小结经用户确认。
- 2026-12-04 `S2-收尾`：受管文件更新并重新登记（verify ok）；执行段 2 关闭。

### 本次交付

- 已交付范围与证据：前置阶段全部完成——overview.md、architecture.md、domain-model.md、4 份 ADR、baseline.md、新增 transform.spec.js 特征测试；受管文件已按收尾要求更新并登记。所有检查实跑通过，基线可区分新增与历史遗留。
- 剩余事项：用户级同名 Skill `brainstorming` 建议停用或卸载；architecture.md 末尾的遗留任务清单（拆 store、清死代码等）待作为后续任务提出。
- 下次从哪里开始：用户提出第一个任务时，走任务流程阶段 1（需求与分级）；先读本文件与 `.viberigor/rules/project.md`。

## 执行段 3（任务：清死代码）

- 类型（接入／升级／前置阶段／首版建设／任务）：任务
- 目标与范围：删除无调用方的死代码——`src/composables/useSnapshot.js`（115 行，零引用）、`src/utils/history/HistoryManager.js`（169 行，从未实例化）与 `src/utils/history/SnapshotManager.js`（108 行，仅被 HistoryManager 使用）；`utils/history/index.js` 去掉对应两个导出
- 关联需求或任务编号、需求目录：无（L1，无需求目录）
- 任务等级（L0–L4）：L1（C1 局部独立 / R1 无行为变化，删除模块无调用方）
- 开始时间：2026-12-04
- 结束时间：2026-12-04

### 步骤表

| 步骤 ID | 阶段 | 动作与完成条件 | 所用 Skill | 状态 | 产物与验证证据 | 下一动作 |
|---|---|---|---|---|---|---|
| S3-1 | 需求与分级 | 核实零引用证据并定级，范围与验收经用户确认 | 主执行者 | 已完成 | grep 全仓零引用；定级 L1；范围/验收 4 条经用户确认（"可以"） | 进入 S3-2 |
| S3-2 | 开发与验证 | 删除 3 文件 + index.js 去导出，跑验证 | 主执行者 | 已完成 | eslint 0 error / 86 warning（基线 88，−2）；test:unit 91 passed / 1 todo；build ✓ 35.23s；grep 源码无残留引用 | 提交并关闭执行段 |

### 事件历史

- 2026-12-04 `S3-1`：用户选定任务 2（清死代码）；证据核实后定级 L1，范围与验收经确认。
- 2026-12-04 `S3-2`：删除完成，三项验证全部通过；ADR-0001 双路径记载同步更新为"已删除，store 命令栈为唯一实现"。

### 本次交付

- 已交付范围与证据：死代码 392 行删除（3 文件 + 2 个导出行）；legacyUndo/Redo 双路径随之消除；eslint warning 存量 88→86。
- 剩余事项：无
- 下次从哪里开始：回到任务流程阶段 1 接下一个任务；候选：拆 store（L3）、isInEdiotr 拼写、babel.config.js/vue.config.js 去留。

## 执行段 4（任务：拆 787 行 store，L3）

- 类型（接入／升级／前置阶段／首版建设／任务）：任务（架构重构）
- 目标与范围：按 .viberigor/changes/split-main-store/ 拆分主 store 为域模块；useMainStore facade 对外导出零变化
- 关联需求或任务编号、需求目录：split-main-store；`.viberigor/changes/split-main-store/`
- 任务等级（L0–L4）：L3（C4 跨模块 / R2 核心链路）
- 开始时间：2026-12-04
- 结束时间：2026-12-04

### 步骤表

| 步骤 ID | 阶段 | 动作与完成条件 | 所用 Skill | 状态 | 产物与验证证据 | 下一动作 |
|---|---|---|---|---|---|---|
| S4-1 | 需求与分级 | proposal.md 落稿，范围与验收经用户确认 | vr-spec-propose | 已完成 | proposal.md（L3 定级、6 条验收、editor-store 能力补记）；提交 1c865e1 | 进入 S4-2 |
| S4-2 | 方案 | design.md 落稿 + 工程评审 | vr-spec-propose + 评审 agent | 已完成 | design.md（8 域模块分组、依赖显式传参、4 检查点）；工程评审：0 BLOCKER / 3 MAJOR 已修 | 进入 S4-3 |
| S4-3 | 规格与任务 | editor-store 规格补记 + tasks.md（CP0–CP3） | vr-spec-propose | 已完成 | specs/editor-store/spec.md（9 条需求）+ tasks.md（4 组 9 任务） | 进入 S4-4 |
| S4-4 | 开发与验证 | CP0 特征测试 → CP1 状态层 → CP2 行为层 → CP3 收尾，按检查点分段提交 | 主执行者（TDD） | 已完成 | CP0 395bfb6/60151ea、CP1 e659bfc、CP2 1ac2423、CP3 f122c1b；store 787→9 文件最大 237 行；导出 71 键逐一不变；lint 0 error / 84 warning、单测 112 passed / 1 todo、7 smoke+build 通过 | 进入 S4-5 |
| S4-5 | 审查与回归 | 阶段 5 审查 + 缺陷修复 + 浏览器 QA 主路径走查 | 主执行者 | 已完成 | 审查确认 9 处失效调用点（根因 723234f），修复 d528c9d；QA 13 项路径全过、console 无错误；证据入 verification.md（3a5d36a） | 进入 S4-6 |
| S4-6 | 规格同步 | editor-store delta 同步到主 specs | vr-spec-sync | 已完成 | .viberigor/specs/editor-store/spec.md 新建（9 条 ADDED 需求合并，自检通过） | 进入 S4-7 |
| S4-7 | 归档 | knowledge.md + 变更目录归档 + 架构文档更新 + 执行段关闭 | vr-spec-archive | 已完成 | knowledge.md（recordSnapshot 双形态缺陷与拆分经验）；归档到 .viberigor/changes/archive/2026-12-04-split-main-store/；architecture.md store 模块行与遗留清单、ADR-0001 Consequences 已更新 | 执行段关闭 |

### 事件历史

- 2026-12-04 `S4-2`：design.md 经用户确认；工程评审 3 处 MAJOR 修正已入稿。
- 2026-12-04 `S4-3`（规格与任务）：editor-store 规格补记（9 条需求）+ tasks.md（4 组 9 任务，CP0–CP3）落稿；阶段 3 门禁自检通过。
- 2026-12-04 `S4-4`：四个检查点经用户逐段确认（CP1/CP2/CP3 各一次"继续"）。
- 2026-12-04 `S4-5`：用户先要求确认键盘删除疑似缺陷，确认后要求修复再做 QA；9 处缺陷修复与 13 项 QA 走查一次完成。
- 2026-12-04 `S4-7`：阶段 6/7 一次完成（用户"继续"确认）；阶段 5 收尾时 `.claude/skills/` 138 个 lint error 阻塞 pre-commit，eslint ignores 加 `.claude/**`（0f9223e）。

### 本次交付

- 已交付范围与证据：787 行 store 拆为 9 文件（最大 237 行），useMainStore 对外 71 键零变化、60 个消费文件零改动；顺带修复 723234f 遗留的 9 处"命令只入栈不执行"缺陷；editor-store 能力首次规格化并同步到主 specs；变更已归档。验证：lint 0 error / 84 warning、单测 112 passed / 1 todo、7 smoke、build、QA 13 项全过。
- 剩余事项：无（`.claude/skills/` 与 skills-lock.json 已经用户决定提交，662d642）
- 下次从哪里开始：回到任务流程阶段 1 接下一个任务；候选：拆 AIGenerator.vue、isInEdiotr 拼写、babel.config.js/vue.config.js 去留；阶段③性能+安全（manualChunks 分包、XSS 审计、ai-backend 加固）。

## 执行段 5（任务：清小尾巴，L1×2）

- 类型（接入／升级／前置阶段／首版建设／任务）：任务（两个独立 L1）
- 目标与范围：①`isInEdiotr` → `isInEditor` 全仓改名（7 处 4 文件，纯内部状态无外部契约）；②删除 babel.config.js（引用未安装的 @vue/cli-plugin-babel）与 vue.config.js（vue-cli webpack 配置，compression-webpack-plugin 未安装，项目实际用 Vite）
- 关联需求或任务编号、需求目录：无（L1，无需求目录）
- 任务等级（L0–L4）：L1（C1 局部 / R1 无行为变化）
- 开始时间：2026-12-04
- 结束时间：2026-12-04

### 步骤表

| 步骤 ID | 阶段 | 动作与完成条件 | 所用 Skill | 状态 | 产物与验证证据 | 下一动作 |
|---|---|---|---|---|---|---|
| S5-1 | 需求与分级 | 核实两任务证据（isInEdiotr 全仓 7 处 4 文件；两个配置的依赖包均未安装） | 主执行者 | 已完成 | 证据核实于会话，用户指令即范围确认 | 进入 S5-2 |
| S5-2 | 开发与验证 | 删 babel.config.js/vue.config.js（提交 b0e5218）→ isInEdiotr→isInEditor 改名（提交 a6f1664） | 主执行者 | 已完成 | 删除后单测+build 通过；改名后 lint 0 error / 84 warning、单测 112 passed；架构文档两处遗留记载同步更新 | 执行段关闭 |

### 本次交付

- 已交付范围与证据：两个 L1 小尾巴清完——vue-cli 时代死配置删除、isInEditor 拼写改正。阶段② 仅剩拆 AIGenerator.vue。
- 剩余事项：无
- 下次从哪里开始：任务流程阶段 1 接「拆 AIGenerator.vue」；之后阶段③性能+安全。

## 执行段 6（任务：拆 AIGenerator.vue，L2）

- 类型（接入／升级／前置阶段／首版建设／任务）：任务
- 目标与范围：AIGenerator.vue（592 行）拆出 utils 纯函数模块与 composable，对外契约零变化
- 关联需求或任务编号、需求目录：split-ai-generator；`.viberigor/changes/split-ai-generator/`
- 任务等级（L0–L4）：L2（C1 局部 / R2 AI 链路，无对外契约变化）
- 开始时间：2026-12-04
- 结束时间：（进行中）

### 步骤表

| 步骤 ID | 阶段 | 动作与完成条件 | 所用 Skill | 状态 | 产物与验证证据 | 下一动作 |
|---|---|---|---|---|---|---|
| S6-1 | 需求与分级 | proposal.md 落稿（L2 定级、6 条验收、ai-generation 能力补记） | vr-spec-propose | 已完成 | proposal.md；提交 ddba195 | 门禁：用户确认范围与验收 |
| S6-2 | 设计 | design.md 落稿（7 项决策、24 键导出清单、风险对策）；用户确认门禁通过 | vr-spec-propose | 已完成 | design.md | 阶段 3：specs delta + tasks.md |
| S6-3 | 规格与任务 | ai-generation delta spec（6 需求 14 场景）+ tasks.md（4 组 6 任务）落稿 | vr-spec-propose | 已完成 | specs/ai-generation/spec.md；tasks.md | 阶段 4：开发实施 |
| S6-4 | 开发实施 | TDD：aiGeneration 16 例先红后绿；utils/composable/接线三文件 <300 行；lint 0 error/84 warning；build 通过；浏览器走查（取消视觉关闭为隐藏标签页 transition 环境因素，旧版对照排除回归）；verification.md、architecture.md 更新 | vr-test-driven-development / vr-incremental-implementation | 已完成 | verification.md；代码提交 68094a8 | 阶段 5：规格一致性检查 |
| S6-5 | 规格一致性检查 | vr-spec-verify：6/6 任务、6 需求全覆盖实现、7 决策全遵循；1 warning（编排场景自动化缺口，QA/存量佐证） | vr-spec-verify | 已完成 | verification.md「规格一致性」节 | 阶段 6：代码审查 |
| S6-6 | 代码审查 | 独立子 agent 审查 ddba195..68094a8：无 Critical/Important，4 条 Minor（测试断言偏弱与 normalizeComponent 入参变异记入 issues.md；文档提交留阶段 7；design.md 风险行矛盾已修正）；结论 Ready to merge: Yes | vr-requesting-code-review | 已完成 | verification.md「审查」节；issues.md；design.md | 阶段 7：交付（spec-sync + 归档 + 产物提交） |
| S6-7 | 交付 | vr-spec-sync：ai-generation 合并进 .viberigor/specs/ai-generation/spec.md（6 需求 14 场景）；vr-spec-archive：归档至 .viberigor/changes/archive/2026-12-04-split-ai-generator/（补 knowledge.md）；verification.md 交付节更新；产物提交 49aa67b（pre-commit 全绿）。执行段 6 关闭 | vr-spec-sync / vr-spec-archive | 已完成（关闭） | 提交 49aa67b；主规格 specs/ai-generation/ | 执行段 6 结束；下一任务：阶段③ 性能+安全 |

## 执行段 6 交付小结

- 变更：split-ai-generator（拆 592 行 AIGenerator.vue），行为零变化
- 提交：ddba195（proposal）→ 68094a8（代码，4 文件）→ 49aa67b（交付产物，10 文件）
- 质量证据：128 单测全绿、lint 0 error/84 warning、build 通过、8 路径浏览器走查、规格一致性无 CRITICAL、代码审查 Ready to merge: Yes
- 遗留：issues.md 2 条（阶段③处理）；升级改动（.claude 删除、.qoder/skills 0.3.0、skills-lock.json、openspec→.viberigor 重命名、.viberigor 升级文档与 workflow-state.md）仍留工作区待用户自查提交

## 执行段 7（升级：Skills 0.1.1 → 0.3.0）

- 类型（接入／升级／前置阶段／首版建设／任务）：升级
- 起止版本号：0.1.1 → 0.3.0（installed 0.3.0 / recorded 0.1.1 / step minor；0.2.0 有迁移事项故执行迁移）
- 开始时间：2026-12-04
- 结束时间：2026-12-04
- 进行中的任务：split-ai-generator（执行段 6）停在阶段 1 门禁，随 changes/ 迁移，升级后从下一阶段按新版流程继续

### 步骤表

| 步骤 ID | 阶段 | 动作与完成条件 | 所用 Skill | 状态 | 产物与验证证据 | 下一动作 |
|---|---|---|---|---|---|---|
| S7-1 | 升级准备 | verify/version 核对；执行段 6 登记（proposal 提交 ddba195） | vr-onboard | 已完成 | version 输出 step minor | 迁移 |
| S7-2 | 0.2.0 迁移 | openspec/changes→.viberigor/changes、openspec/specs→.viberigor/specs（git mv）、.openspec.yaml→change.yaml（git mv×2）、删空 openspec/、manifest paths 更新 | vr-onboard | 已完成 | git mv 保留历史；grep 确认 .viberigor 内 openspec 引用 0 处残留 | 流程更新 |
| S7-3 | 0.3.0 流程更新 | engineering.md 8 处（范围外问题节、提交约定表、路径）、engine.md 3 处（vr-issue-capture 行等）、verification-template.md 加范围外问题行、README/规则路径更新、安装表加 vr-issue-capture | vr-onboard | 已完成 | 上述文件编辑完成 | 收尾 |
| S7-4 | 收尾 | record 登记 5 个受管文件、stamp 写入 0.3.0、verify 通过；汇报并提醒用户自行检查提交 | vr-onboard | 已完成 | manifest version=0.3.0；verify 全绿 | 回到 split-ai-generator 阶段 1 门禁 |

### 交付

- 改动均未提交（升级不做本地提交），留给用户检查后自行提交：.viberigor/ 全部升级改动、.claude/skills/ 删除、skills-lock.json 更新。
- split-ai-generator 需求目录已迁移到 `.viberigor/changes/split-ai-generator/`，从阶段 2 起按 0.3.0 流程继续。

## 执行段 8（任务：阶段③ 性能+安全，L2）

- 类型（接入／升级／前置阶段／首版建设／任务）：任务
- 变更名与目录：stage3-perf-security；`.viberigor/changes/stage3-perf-security/`
- 开始时间：2026-12-05
- 进行中的阶段：阶段 1（proposal 落稿，待用户确认范围与验收门禁）
- 范围（用户确认的共享理解）：manualChunks 分包（不改引入方式）+ 主 chunk<300kB（原始体积）+ CI 体积门禁；VText v-html CRITICAL 修复（DOMPurify，唯一新增运行时依赖）+ ComponentList 图标渲染去 v-html；ai-backend 本地工具级加固（body 限制/速率限制/超时/错误不外泄，不加新依赖）；.env 出库（用户本人轮换 key，不在任务内）；issues.md 2 条并入。不做：TS 迁移、账号云持久化、新功能、生产级后端加固、git 历史重写。

### 步骤表

| 步骤 ID | 阶段 | 动作与完成条件 | 所用 Skill | 状态 | 产物与验证证据 | 下一动作 |
|---|---|---|---|---|---|---|
| S8-0 | 前置调研 | 独立子 agent 查明现状：主 chunk 1028.86kB(gzip 340.61)、element-plus 全量、VText v-html CRITICAL 链路、ai-backend 无限制、.env 已推 origin/main | Explore 子 agent | 已完成 | 调研报告（见 grilling 会话记录与 proposal 现状引用） | 阶段 1 |
| S8-1 | 需求与分级 | proposal.md 落稿（L2 定级、8 条验收、text-sanitization 与 ai-backend-service 两个新能力）；升级批次已提交 3ee871a、工作区干净 | vr-spec-propose | 已完成 | change.yaml；proposal.md | 门禁：用户确认范围与验收 |
| S8-2 | 设计 | design.md 落稿（9 项决策：manualChunks 函数式分组、独立门禁脚本、sanitizeHtml 共享工具收敛净化、iconfont 改 :class 绑定、dompurify+jsdom 两依赖、后端手写限制、错误二分治理、.env 出库、normalizeComponent 不可变 + 时序断言加强）；Open Questions 无 | vr-spec-propose | 已完成 | design.md | 阶段 3：specs delta + tasks.md |
| S8-3 | 规格与任务 | 两份 delta specs 落稿（text-sanitization：2 需求 6 场景；ai-backend-service：4 需求 7 场景）+ tasks.md 落稿（5 组 12 任务，依赖排序，含 TDD 与浏览器走查） | vr-spec-propose | 已完成 | specs/text-sanitization/spec.md；specs/ai-backend-service/spec.md；tasks.md | 阶段 4：开发实施（TDD），从任务组 1 开始 |
| S8-4 | 开发实施 | 组 1-4 全部完成（提交 3b67576 分包+门禁、组2 XSS 净化+ComponentList、组3 后端加固+.env 出库、70eccb1 遗留清理）；组 5 集成验证完成：test:unit 134 passed / lint 0 error 82 warning（对账 84→82）/ build+check:bundle 通过 / smoke 16-16 / 浏览器走查主路径含 AI 真实成功路径与重试路径；verification.md 落稿；issues #1 #2 关闭、新增 #3 #4 #5 | vr-test-driven-development 等 | 已完成 | verification.md；提交 3b67576、组2、组3、70eccb1、组5 收官提交 | 门禁：用户确认进阶段 5 规格一致性 |
| S8-5 | 规格一致性 | vr-spec-verify 核对基线 8b12490：12/12 任务、6/6 ADDED 需求全部找到实现、design 9 决策全部遵循；9/16 场景自动化覆盖，4 warning（覆盖缺口有 QA/实现核对佐证）+ 1 suggestion（design 文案措辞），无 CRITICAL | vr-spec-verify | 已完成 | verification.md 规格一致性节 | 门禁：用户确认进阶段 6 代码审查 |
| S8-6 | 代码审查 | 独立子 agent 审查 0dcb06f..8b12490 并独立复跑验证（134 单测/0 error/门禁通过）；无 CRITICAL，4 WARNING（JSON 解析错误泄露 stack、限流 Map 不清扫、iconfont fallback 丢 20px、startsWith 文案清单弱耦合）+ 5 SUGGESTION；安全关键点核对正确（限流不信任 XFF、中间件顺序、净化覆盖全仓 v-html） | 独立子 agent | 已完成 | verification.md 审查节 | 门禁：用户裁定 #1 #3 修复、#2 #4 接受，进阶段 7 |
| S8-7 | 审查修复 | TDD 修复 #1：smoke 场景 6 红复现 stack 泄露 → server.js 补 entity.parse.failed 400 + 终态兜底 500，smoke 20/20；修复 #3：ComponentList scoped 改 &.iconfont 匹配同元素；回归：lint 82 warning/0 error（新增 warning 经 eslint-disable 处理持平）、test:unit 134 passed、build+check:bundle 通过 | 主执行者 | 已完成 | 提交 163e6da | 阶段 7：vr-spec-sync 合并主规格 → vr-spec-archive 归档 |
| S8-8 | 交付 | vr-spec-sync：text-sanitization（2 需求/6 场景）与 ai-backend-service（4 需求/7 场景）均新建主规格，自检通过；vr-spec-archive：补 knowledge.md 后归档至 .viberigor/changes/archive/2026-12-05-stage3-perf-security（13/13 任务完成，产物齐全）；收官汇报 | vr-spec-sync；vr-spec-archive | 已完成 | .viberigor/specs/text-sanitization/spec.md；.viberigor/specs/ai-backend-service/spec.md；archive/2026-12-05-stage3-perf-security/ | 变更关闭；推送/PR/合并与 issues 提交留用户决定；用户人工待办：轮换 LLM API key、真实浏览器确认 AI 对话框取消动画 |

## 执行段 9（升级：Skills 0.3.0 → 0.5.0）

- 类型（接入／升级／前置阶段／首版建设／任务）：升级
- 起止版本号：0.3.0 → 0.5.0（installed 0.5.0 / recorded 0.3.0 / step minor）
- 开始时间：2026-12-05
- 结束时间：2026-12-05
- 进行中的任务：无（stage3-perf-security 已在 S8-8 归档关闭；0.4.0 迁移事项仅针对新项目，本历史项目跳过）

### 步骤表

| 步骤 ID | 阶段 | 动作与完成条件 | 所用 Skill | 状态 | 产物与验证证据 | 下一动作 |
|---|---|---|---|---|---|---|
| S9-1 | 升级准备 | verify（全部 ok）/ version（step minor）；核对工作区（.viberigor 与入口干净）；执行段 8 确认已关闭 | vr-onboard | 已完成 | version 输出 step=minor | 流程更新 |
| S9-2 | 0.5.0 迁移（PR 模板） | 项目无自有 PR 模板（.github/.gitlab 均无），复制 pr-template.md 到 `.viberigor/workflow/templates/` | vr-onboard | 已完成 | templates/pr-template.md 新建 | 流程更新 |
| S9-3 | 流程更新 | engineering.md 按 0.5.0 重写（0.4.0 需求来源节、0.5.0 阶段 6 PR 描述与提交约定、历史项目删减首版/roadmap 相关句段）；"项目命令与文档位置"保留原有实值并新增 PR 模板行；README.md 模板索引补 PR 描述；5 个既有模板 diff 为 SAME 未重写；engine.md diff 仅项目化差异未重写 | vr-workflow-setup | 已完成 | engineering.md、README.md 重写；pr-template.md 登记 | 收尾 |
| S9-4 | 规则核对 | vr-rule-system 验收：4 scopes + 2 topics 链接完好、引用无环；规则正文 9 章节与新版 project-rules-template 完全对齐，无缺口无多余 | vr-onboard | 已完成 | 核对输出全 ok | 收尾 |
| S9-5 | 收尾 | record 3 项（engineering.md、README.md、pr-template.md）、stamp 写入 0.5.0、verify 全绿（18 项 ok）、version step=none；执行记录当前摘要已纠正（原摘要停留在 stage3 阶段 1 门禁的过期状态） | vr-onboard | 已完成 | manifest version=0.5.0 | 用户检查后自行提交 |
