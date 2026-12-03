# 项目文件协议

所有接入都作用于用户指定的目标项目。目标项目与本套 Skill 的源码仓库是两回事。

## 文件布局

路径按这个顺序确定：用户本次指定 → 项目已有的同类位置 → 下表默认值。项目已有等价位置时登记并沿用。目录在有实际内容时才创建。

| 内容 | 默认位置 |
|---|---|
| 产物索引与读取顺序 | `.viberigor/README.md` |
| 接入清单 | `.viberigor/manifest.json` |
| 工程流程正文 | `.viberigor/workflow/engineering.md` |
| 项目版 Engine | `.viberigor/workflow/engine.md` |
| 流程用到的模板 | `.viberigor/workflow/templates/` |
| 执行记录 | `.viberigor/state/workflow-state.md` |
| 全局规则正文 | `.viberigor/rules/project.md` |
| 目录规则 | `.viberigor/rules/scopes/<模块名>.md` |
| 规则专题 | `.viberigor/rules/topics/<专题名>.md` |
| 跨需求的项目资料 | `.viberigor/artifacts/project/` |
| 单个需求的全部文档 | `openspec/changes/<需求名>/`，见“需求产物” |
| 正式规格 | `openspec/specs/<能力>/spec.md` |
| 技能、CI、检查脚本 | 各工具和 Agent 的原生位置 |

写入分工：入口文件、manifest 和执行记录由主执行者统一写；模块只写自己的正文。

## 入口受管区块

在 Agent 的项目入口（如 `AGENTS.md`、`CLAUDE.md`）里维护唯一一对标记，只改标记内的内容，区块外的用户正文原样保留。

```md
<!-- viberigor:begin -->
开始工作前先读执行记录，核对未完成步骤的实际状态，再从那里继续。
在当前工作区执行，沿用现有分支和已有改动，不使用 worktree。
- 执行记录：<实际相对路径>
- 工程流程：<实际相对路径>
- 项目规则：<实际相对路径>，并按其中的目录索引和专题索引补读命中的规则
<!-- viberigor:end -->
```

生成时填入真实路径，删去未接入的行。相对路径以入口文件所在目录为基准。目标 Agent 支持原生导入时用原生导入，否则保留上面的“先读”要求。

再次运行时更新同一个区块。发现单边标记、重复区块，或两份入口的规则相互矛盾时，列出具体条目和影响，暂停受影响的写入并询问用户。

## 更新前对比

manifest 的 `files` 记录每个受管文件上次写入时的 sha256。更新任何已有的受管文件前，先计算它当前的哈希并与记录比较：

- 一致：用户没有改过，直接更新。
- 不一致，或文件存在但 manifest 里没有记录：有本体系之外的修改。停下来向用户展示差异，由用户决定保留自己的修改、接受新版本，还是手工合并。
- 文件已被删除：告诉用户，询问是重新生成还是从清单里移除。

每次写入后立即更新 `files` 里对应的哈希。入口文件只对受管区块算哈希：取两个标记之间的内容（不含标记行），键写成 `<入口文件>#viberigor`。

计算哈希的命令见 [安装核对](installation.md)。

## manifest

`.viberigor/manifest.json` 记录三类信息，初始内容见 [manifest 模板](../assets/manifest-template.json)：

- `targets`：本项目接入的 Agent 及其入口文件。
- `paths`：上表各项的实际路径，未接入的填 `null`。
- `files`：受管文件的相对路径到 `sha256:<十六进制值>` 的映射。受管文件是本体系生成的流程正文、项目版 Engine、模板、规则正文、目录规则、专题、索引，以及入口文件的受管区块。执行记录和各需求目录里的文档不算受管文件。

```json
"files": {
  ".viberigor/workflow/engineering.md": "sha256:3f2a…",
  "CLAUDE.md#viberigor": "sha256:9c41…"
}
```

更新时保留已有字段和另一模块写入的数据。

## 执行记录

执行记录是中断后恢复的唯一依据，格式见 `vr-workflow-setup` 的执行记录模板。它有三部分：

- **当前摘要**：项目分支、当前阶段和步骤、阻塞、下一动作。
- **步骤表**：每步的动作、所用 Skill、状态、产物和验证证据。
- **事件历史**：每次状态变化追加一行，写明时间、步骤和发生了什么。

每步开始前标为 `进行中`，结束后立即写结果。只有证据满足完成条件才标 `已完成`。恢复时先核对 `进行中` 步骤的真实结果（文件是否已写、安装是否已落盘、提交是否已存在），再继续。

任务的完成状态以需求目录里的 `tasks.md` 为准，执行记录只记流程推进并关联需求目录。

## 需求产物

一个 L2 及以上需求的全部文档放在同一个需求目录 `openspec/changes/<需求名>/`：

| 文件 | 内容 | 写入阶段 |
|---|---|---|
| `.openspec.yaml` | 变更的元信息 | 1 |
| `proposal.md` | 为什么做、改什么、等级、需保留的行为、验收条件 | 1 |
| `design.md` | 影响分析、技术决策、兼容、回归范围、回退 | 2 |
| `specs/<能力>/spec.md` | 规格变更 | 3 |
| `tasks.md` | 任务清单，唯一的计划和任务状态 | 3 |
| `verification.md` | 任务验证、规格一致性、回归、审查、QA、验收证据、交付状态 | 4–6 |
| `knowledge.md` | 本需求沉淀的经验 | 7 |

目录结构和文件格式与 OpenSpec 兼容，细则见 `vr-spec-propose` 的格式说明。正式规格在 `openspec/specs/<能力>/spec.md`，只通过规格同步或变更归档修改。

需求结束时整个目录移到 `openspec/changes/archive/YYYY-MM-DD-<需求名>/`。跨需求共享的资料放 `.viberigor/artifacts/project/`，需求文档引用它们：

| 资料 | 位置 |
|---|---|
| 项目概况、测试基线 | `context/overview.md`、`context/baseline.md` |
| 架构、领域模型、ADR | `architecture/architecture.md`、`architecture/domain-model.md`、`architecture/decisions/` |
| PRD、首版拆分（新项目） | `product/prd.md`、`product/roadmap.md` |

同一需求的子任务、重试和跨会话恢复共用原目录。产物清单由任务等级决定，见工程流程的“任务分级”。

## 使用 Skill

- 使用 Skill 时把本需求目录和要写的具体文件路径交给它。
- 用完后查看 `git status` 和差异；出现计划外的文件时停下询问用户。

## 验收

接入或更新完成前逐项核对：

- 受管区块唯一，区块外内容未变。
- 入口、流程、规则、索引里的每个引用都指向真实存在的文件。
- manifest 的每个路径与实际文件一致，`files` 里每个受管文件的哈希与磁盘上的内容一致。
- 汇报时把“文件已写入”和“已在目标 Agent 里确认加载”分开说；后者未实测就写“待验证”。
