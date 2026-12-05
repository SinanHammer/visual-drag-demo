# .viberigor 文件索引

本目录是 VibeRigor 工程体系的产物根目录。读取顺序：

1. **入口文件**：`agents.md`（Qoder / Codex 共用）、`CLAUDE.md`（Claude Code）——两者各有相同的受管区块，指向本目录内的文件。
2. **执行记录**：`.viberigor/state/workflow-state.md`——每次开始工作先读它，核对未完成步骤的实际状态，再从那里继续。
3. **项目规则**：`.viberigor/rules/project.md`——编码准则、全局约束、目录索引、专题索引、验证矩阵；按目录索引补读 `rules/scopes/`，按专题索引补读 `rules/topics/`。
4. **工程流程**：`.viberigor/workflow/engineering.md`——历史项目前置阶段 + 七阶段任务流程。
5. **项目版 Engine**：`.viberigor/workflow/engine.md`——能力对应哪个 Skill 在这里查。
6. **模板**：`.viberigor/workflow/templates/`——验证记录、经验记录、架构、测试基线、项目概况、PR 描述。
7. **需求产物**：`.viberigor/changes/<需求名>/`（第一个 L2 及以上需求建立时创建）、正式规格 `.viberigor/specs/`。
8. **项目资料**（前置阶段产物，2026-12-04）：
   - `.viberigor/artifacts/project/context/overview.md`——项目概况（技术栈、代码地图、主链路）
   - `.viberigor/artifacts/project/context/baseline.md`——测试基线（检查结果、已知失败、覆盖缺口）
   - `.viberigor/artifacts/project/architecture/architecture.md`——架构（模块依赖、数据流、接口契约）
   - `.viberigor/artifacts/project/architecture/domain-model.md`——领域术语表
   - `.viberigor/artifacts/project/architecture/decisions/`——ADR（0001 历史命令模式、0002 画布文档 v1、0003 AI 校验管线、0004 质量门禁）

受管文件清单与哈希见 `.viberigor/manifest.json`。
