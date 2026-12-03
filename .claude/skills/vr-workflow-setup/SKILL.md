---
name: vr-workflow-setup
description: 为新项目或历史项目配置规格驱动的工程流程：一次性的前置阶段加每个任务都走的七阶段任务流程。也用于只更新工作流。
---

# 配置工程流程

把工程流程写进用户指定的目标项目。本 Skill 只写流程正文和项目版 Engine；入口文件、manifest 和执行记录由 `vr-onboard` 统一写。

共享协议在已安装的 `vr-onboard` 里：[项目文件协议](../vr-onboard/references/project-contract.md)、[Engine](../vr-onboard/references/engine.md)、[安装核对](../vr-onboard/references/installation.md)。找不到 `vr-onboard` 时停下，告诉用户先安装本仓库的全部 Skill，并给出安装核对里的安装命令。

## 1. 确定项目类型

- **新项目**（没有代码和提交历史）：[新项目前置阶段](references/greenfield-prelude.md) 加 [任务流程](references/task-workflow.md)。
- **历史项目**：[历史项目前置阶段](references/brownfield-prelude.md) 加 [任务流程](references/task-workflow.md)。

按协议读取或初始化执行记录（模板见 [执行记录模板](assets/workflow-state-template.md)），登记本次执行段。

完成标准：项目类型和目标 Agent 已明确，执行段已登记。

## 2. 生成流程正文

1. 读所选的前置阶段和任务流程，生成项目的流程正文，默认写到 `.viberigor/workflow/engineering.md`。保留阶段顺序、每阶段的能力、固定产物和门禁；填入项目真实的构建与验证命令和文档位置。
2. 把 Engine 项目化到 `.viberigor/workflow/engine.md`：对照表只保留安装核对确认已装上的 Skill，缺失的行记为缺口。
3. 把模板复制到 `.viberigor/workflow/templates/`：[验证记录](assets/verification-template.md)、[经验记录](assets/knowledge-template.md)；新项目另加 [PRD](assets/prd-template.md) 和 [首版拆分](assets/roadmap-template.md)。
4. 把流程正文里对本仓库文件的引用全部改成项目内的真实路径。
5. 创建 `openspec/specs/`、`openspec/changes/` 和 `openspec/changes/archive/`，已存在的保留。
6. 生成 `.viberigor/README.md`，列出各份正文的位置和读取顺序。

完成标准：流程正文和项目版 Engine 里的每个引用都指向项目内存在的文件；流程里出现的每个能力都能在项目版 Engine 里查到。

## 3. 交接

配置完成即停。向 `vr-onboard` 或用户交付：写了哪些文件、缺口、待验证项。前置阶段和业务研发等用户提出时再按流程开始。
