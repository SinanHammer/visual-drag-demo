# 新项目前置阶段

配置到项目时，把本文和 [任务流程](task-workflow.md) 一起生成为项目的工程流程正文，填入项目真实的命令和路径。

下面三个阶段为整个产品做一次。之后按首版拆分的顺序，把每个变更各走一遍任务流程，直到首版交付；首版之后的新需求同样走任务流程。能力对应哪个 Skill 查 [Engine](../../vr-onboard/references/engine.md)。

每个阶段的固定产物齐全并通过门禁后，输出阶段小结，等用户确认再进入下一阶段。

## 1. 产品定义

输入：用户的产品想法。

能力：想法还模糊时用构想打磨；然后用需求澄清逐项追问，直到目标用户、要解决的问题、MVP 范围和验收都清楚。完成后用反方检查做一次评审，发现产品问题就留在本阶段修订。

固定产物：`.viberigor/artifacts/project/product/prd.md`，按 [PRD 模板](../assets/prd-template.md) 填写。

门禁：用户确认产品目标、MVP 范围和核心需求。

## 2. 架构

输入：已确认的 `prd.md`。

能力（按顺序）：领域建模 → 方案比较（技术选型与整体结构）→ 模块设计 → 接口设计。用到框架或库的地方依据官方文档。关键决策用决策记录留档，完成后做工程评审。

固定产物：

- `.viberigor/artifacts/project/architecture/architecture.md`：技术栈及选型理由、模块职责与依赖、数据流、对外接口契约、工程约定（目录结构、构建与测试命令）。
- `.viberigor/artifacts/project/architecture/domain-model.md`：术语、实体、职责、关系。
- `.viberigor/artifacts/project/architecture/decisions/`：ADR。

门禁：用户确认技术选型和模块边界；PRD 里的每条核心需求都能对应到模块。

项目规则由 `vr-rule-system` 在接入时建设；架构确定后补充目录规则和验证命令。

## 3. 首版拆分

输入：`prd.md`、`architecture.md`。

能力：任务拆解。把首版拆成有先后顺序的若干个变更，每个变更能独立交付和验证。第一个变更搭好工程骨架：可运行的构建、测试框架、规则检查和一条贯通的最小链路。

固定产物：`.viberigor/artifacts/project/product/roadmap.md`，按 [首版拆分模板](../assets/roadmap-template.md) 填写。

门禁：MVP 范围内的每条核心需求都落在某个变更里；每个变更的前置变更都排在它前面；用户确认顺序。

## 首版建设

按 `roadmap.md` 的顺序，每个变更走一遍 [任务流程](task-workflow.md)，变更名用 `roadmap.md` 里的名称。一个变更交付并归档后，在 `roadmap.md` 里把它标为已完成，再开始下一个。

第一个变更交付后建立测试基线：执行构建、类型检查、Lint 和全部测试，把命令和结果写进 `.viberigor/artifacts/project/context/baseline.md`。此后每个变更交付时更新它，用来区分新增失败和已知失败。

范围或架构在建设中发生变化时，先更新 `prd.md`、`architecture.md` 和 `roadmap.md` 并得到用户确认，再继续。
