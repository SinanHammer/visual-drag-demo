# 升级说明

本文按版本记录升级时要处理的事项，新版本写在最前面。`vr-onboard` 的“升级”范围按本文执行，步骤见 [升级](upgrade.md)。

当前版本号在 `vr-onboard` 目录下的 `VERSION` 文件里，写成 `主.次.修`：

| 变化的一段 | 含义 | 升级时做什么 |
|---|---|---|
| 修订号 | 只改了 Skill 正文的措辞或修了缺口 | 登记新版本号，受管文件不动 |
| 次版本号 | 流程、Engine 或模板的内容变了 | 重新生成流程类受管文件 |
| 主版本号 | Skill 有删除或改名，受管文件的路径或入口区块的格式变了 | 先执行迁移事项，再重新生成 |

## 每个版本怎么写

每个版本一节，标题是版本号，固定写下面五项，没有的写“无”：

- **变化**：这一版改了什么，一两句。
- **删除的 Skill**：逐个写目录名。
- **改名的 Skill**：逐个写“旧目录名 → 新目录名”。
- **迁移事项**：受管文件的路径变动、manifest 字段变动、入口区块格式变动等，写成可以逐条执行的步骤。
- **进行中的任务**：升级时有未结束的任务该怎么处理。主版本必须写；写“无”表示只能先把任务做完再升级。

删除和改名只在主版本里做。

## 0.2.0

- **变化**：需求目录和正式规格从项目根的 `openspec/` 移进 `.viberigor/`，项目里不再有独立的 `openspec/` 目录。变更的元信息文件 `.openspec.yaml` 改名为 `change.yaml`，不再写 `schema`。规格变更的格式不变。
- **删除的 Skill**：无
- **改名的 Skill**：无
- **迁移事项**：项目里没有 `openspec/` 目录时跳过第 1 至 3 条。
  1. 确认 `.viberigor/changes/` 和 `.viberigor/specs/` 都不存在；任何一个已存在就停下问用户怎么合并。
  2. 把 `openspec/changes/` 移到 `.viberigor/changes/`，`openspec/specs/` 移到 `.viberigor/specs/`。项目是 Git 仓库时用 `git mv`，保留历史。
  3. 把 `.viberigor/changes/` 下每个需求目录（包括 `archive/` 里的）的 `.openspec.yaml` 改名为 `change.yaml`，内容不用改。
  4. `openspec/` 里还剩别的文件时（例如 OpenSpec 命令行生成的 `project.md`、`AGENTS.md`），列给用户，由用户决定去留；已经空了就删掉这个目录。
  5. 把 manifest 的 `paths.changes` 改成 `.viberigor/changes`，`paths.specs` 改成 `.viberigor/specs`。项目当初登记的是自己的其他位置时保持不动，并告诉用户。
  6. 在 `.viberigor/` 和各入口文件里搜索 `openspec/` 和 `.openspec.yaml`。受管文件里的由第 4 步重新生成时更新；执行记录、项目资料、规则正文和各需求文档里的逐处改成新路径。
- **进行中的任务**：迁移只移动文件，阶段划分和产物没有变。未结束的任务随 `changes/` 一起移动，升级后在执行记录里把它的产物路径改成新位置，从下一阶段起按新版流程继续。

## 0.1.1

- **变化**：修正 README 与安装文档的示例命令，`--skill '*'` 改为 `--skill "*"`：cmd.exe 不剥离单引号，Skills CLI 会收到带引号的参数而报 `SKILLS_NO_MATCHING_SKILLS`；双引号在 POSIX shell、cmd 与 PowerShell 下都会被剥离，行为一致。
- **删除的 Skill**：无
- **改名的 Skill**：无
- **迁移事项**：无
- **进行中的任务**：无

## 0.1.0

- **变化**：第一个带版本号的版本。新增“升级”范围，manifest 新增 `version` 字段。
- **删除的 Skill**：无
- **改名的 Skill**：无
- **迁移事项**：无。manifest 里没有 `version` 的旧接入按 [升级](upgrade.md) 的“旧接入”处理。
- **进行中的任务**：流程的阶段划分和产物没有变。停在阶段边界的任务升级后从下一阶段起按新版流程继续。
