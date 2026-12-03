# Engine：能力对照、自动推进与阶段确认

Engine 是主执行者照本文履行的职责：按阶段自动选 Skill、推进、在阶段结束时交给人确认。

工程流程文档只写**能力**（如“需求澄清”“变更提案”）。能力对应哪个 Skill，只在本文的对照表里维护；Skill 改名或替换时只改这一处。

配置工作流时，`vr-workflow-setup` 把本文项目化到 `.viberigor/workflow/engine.md`：对照表只保留项目里实际装上的行，并填入项目的真实路径。

## 自动推进

1. 读执行记录，定位当前阶段和步骤。
2. 按工程流程取得本步需要的能力，在对照表里查到 Skill，按目标 Agent 加载 Skill 的方式使用它。
3. 把产物写到本需求目录，在步骤表登记所用 Skill、产物和验证证据。
4. 本阶段的固定产物齐全且验证通过后，输出阶段小结并停下等用户确认。
5. 用户确认后进入下一阶段。

阶段进行中遇到以下情况立即停下询问用户：需求或验收有歧义、发现与已确认方案矛盾的事实、要改公共接口或核心架构、验证失败且同一方法已重试无果、需要推送、合并、发布或改线上数据。

Skill 执行完把产物交回当前阶段，下一步用哪个 Skill 由本文决定。Skill 正文里建议的后续步骤与工程流程不一致时，以工程流程为准。

## 阶段小结

每个阶段结束时固定输出四项，然后等待用户说“继续”或提出修改：

1. **产物**：本阶段生成或更新的文件及路径。
2. **验证**：实际运行的命令或检查，以及结果。
3. **未解决**：遗留问题、未覆盖的范围、需要用户决定的事项。
4. **下一阶段**：将要做什么、会用到哪些能力。

L0 和 L1 任务整个任务只输出一次小结。

## 能力对照表

表里的 Skill 都在本仓库的 `skills/` 下，随安装一起装进项目。上游来源见仓库根目录的 `UPSTREAM.md`。

### 需求与产品

| 能力 | Skill | 何时用 |
|---|---|---|
| 构想打磨 | `vr-idea-refine` | 想法还模糊，需要先发散再收敛 |
| 需求澄清 | `vr-grilling` | 需求、范围或验收不清楚，逐项追问 |
| 需求探索 | `vr-spec-explore` | 问题本身还没想清楚，先讨论和调查，不写任何文件 |
| 方案比较 | `vr-brainstorming` | 目标清楚，有多个可选方案；产出确认过的设计 |
| 反方检查 | `vr-doubt-driven-development` | 关键推断、重要决策、PRD 完成后的评审 |

### 架构与设计

| 能力 | Skill | 何时用 |
|---|---|---|
| 领域建模 | `vr-domain-modeling` | 统一术语、实体和关系 |
| 模块设计 | `vr-codebase-design` | 模块的职责、接口和依赖 |
| 存量架构分析 | `vr-improve-codebase-architecture` | 分析现有模块的耦合与边界 |
| 接口设计 | `vr-api-and-interface-design` | 公共契约或跨模块数据格式变化 |
| 决策记录 | `vr-documentation-and-adrs` | 重要决策需要留档；检查文档是否过期 |
| 依据官方文档 | `vr-source-driven-development` | 用到框架或库，做法要以官方文档为准 |
| 上下文整理 | `vr-context-engineering` | 组织项目资料和规则文件 |
| 工程评审 | `vr-requesting-code-review` | L3 及以上的方案评审，评审对象是 `design.md` |

### 规格与任务

| 能力 | Skill | 何时用 |
|---|---|---|
| 变更提案 | `vr-spec-propose` | 建立需求目录，生成当前阶段要求的产物：提案、设计、规格变更、任务 |
| 任务拆解 | `vr-planning-and-task-breakdown` | 检查 `tasks.md` 的任务粒度和依赖；首版拆分 |
| 规格一致性检查 | `vr-spec-verify` | 阶段 5 的第一步 |
| 规格同步 | `vr-spec-sync` | 交付时把规格变更合并进正式规格 |
| 变更归档 | `vr-spec-archive` | 任务结束时归档需求目录 |

### 实施

| 能力 | Skill | 何时用 |
|---|---|---|
| 测试驱动 | `vr-test-driven-development` | 每个改变行为的任务，先写失败的测试 |
| 增量实现 | `vr-incremental-implementation` | 每个任务的实现，小步切分 |
| 调试 | `vr-systematic-debugging` | 缺陷或验证失败 |
| 完成前验证 | `vr-verification-before-completion` | 每个阶段门禁和声称完成之前 |

### 专项

| 能力 | Skill |
|---|---|
| 前端工程 | `vr-frontend-ui-engineering` |
| 代码简化 | `vr-code-simplification` |
| 迁移 | `vr-deprecation-and-migration` |
| 性能优化 | `vr-performance-optimization` |
| 安全加固 | `vr-security-and-hardening` |
| 流水线 | `vr-ci-cd-and-automation` |
| 可观测性 | `vr-observability-and-instrumentation` |
| 无障碍 | `vr-accessibility-engineering` |

### 验证与交付

| 能力 | Skill | 何时用 |
|---|---|---|
| 代码审查 | `vr-requesting-code-review` | 默认 |
| 存量审查 | `vr-code-review-and-quality` | 历史项目的系统性审查 |
| 处理审查意见 | `vr-receiving-code-review` | 收到审查意见后 |
| 浏览器测试 | `vr-browser-testing-with-devtools` | Web 产品的真实路径 QA；需要目标 Agent 有浏览器工具 |
| Git 与版本 | `vr-git-workflow-and-versioning` | 提交、分支、PR、版本 |
| 上线准备 | `vr-shipping-and-launch` | 需要上线检查和回退条件 |

以下工作没有专门的 Skill，由主执行者按工程流程直接做：代码库扫描、测试基线、任务执行循环、经验记录。

## 选择规则

- 一个问题用一个主 Skill，由它统一修订产物。辅助 Skill 只给意见，由主 Skill 落到产物上。
- 换主 Skill 的条件只有三种：Skill 不可用、任务性质变了、证据表明当前方法推进不下去。换之前把已有成果和原因写进事件历史，接任的 Skill 在原产物上继续。
- 多个 Skill 的意见冲突时，按需求、代码现状、接口契约和测试结果裁决；证据不足或涉及重要取舍时询问用户。
- 表里的 Skill 用不了时，先按安装核对检查它是否装上、名称是否一致；确实不可用就停下询问用户。

## 对目标 Agent 的要求

流程只依赖两样东西：目标 Agent 能加载项目里的 Skill，以及会读项目入口文件。下面的功能有就用，没有时按右列处理，流程照常进行。

| 功能 | 没有时 |
|---|---|
| 子 agent | 主执行者自己做，独立审查改为换一个新会话或由用户审查 |
| 按路径自动加载规则 | 按项目规则里的目录索引手工匹配并读取 |
| 浏览器工具 | 跑端到端测试，在 `verification.md` 里注明“未做真实浏览器验证” |
| 钩子 | 不使用；门禁靠阶段小结和用户确认 |
