# 验证记录：split-main-store

任务起点提交：d8b5d2b

## 任务验证

每个任务完成时追加一行。只有这里有通过记录的任务才能在 `tasks.md` 里打勾。

| 任务 | 运行的命令或检查 | 结果 | 备注 |
|---|---|---|---|
| 1.1 | `npx vitest run src/store/__tests__/storeBehavior.spec.js` | 10 passed | 首轮 1 例失败系测试预期写错（误以为 recordSnapshot 会调 execute）；核实 Shape.vue:133-143 真实调用方后修正为"只入栈不执行"，全绿。**顺带发现疑似缺陷**：shortcutKey.js:75-80 键盘删除只把 DeleteCommand 入栈但从不执行（无调用方调 execute），组件可能并未被删除——待阶段 5 审查确认，不在本重构范围内修改 |
| 1.2 | `npm run test:unit` | 112 passed / 1 todo | 首轮 2 例失败均系测试预期与真实行为偏差：①粘贴后只清 copyData，isCut 保持 true（按实际捕获）；②真实组件自带 animations: [] 数组。修正后全量 112 passed / 1 todo，无回归 |
| 2.1 | `npm run test:unit` | 112 passed / 1 todo | componentState.js 新建（47 行），4 ref + 4 方法原样搬移；index.js 改组装调用。No test needed：行为由 1.1/1.2 特征测试保护 |
| 2.2 | `npm run test:unit` | 112 passed / 1 todo | canvasState.js（87 行，6 ref + 9 方法，aceSetcurComponent/setClickComponentStatus 显式接收 componentState 依赖）与 editorArea.js（47 行，editor/areaData/menu 三态 + 4 方法）新建。No test needed：搬运性重构 |
| 2.3 | `npm run lint:check` + `npm run test:unit` + 导出名对照脚本 | 0 error / 112 passed / 71 键逐一相同 | 导出名对照：与 `git show ab451c2:src/store/index.js` 的返回对象逐一比对，71 键无缺失无新增且顺序一致；warning 与 CP0 基线持平（eslint . 89 条全仓，store 目录 7 条均为既有存量）；index.js 787→697 行 |
| 3.1 | `npm run test:unit` | 112 passed / 1 todo | history.js 新建（121 行），双栈 + 8 方法原样搬移，isCommand 与 recordSnapshot 双形态判断只留本文件；index.js 相应段落删除。No test needed：行为由 1.1 特征测试保护 |
| 3.2 | `npm run test:unit`（含 mainStore.spec.js） | 112 passed / 1 todo | componentActions.js 新建（129 行），10 个 action 原样搬移，显式依赖 { componentData, curComponent, curComponentIndex, recordSnapshot }；mainStore.spec.js 4 例通过。No test needed：行为由既有单测保护 |
| 3.3 | `npm run lint:check` + `npm run test:unit` + `npm run test:persistence` + 导出名对照脚本 | 0 error / 112 passed / PERSISTENCE_SMOKE_OK / 71 键逐一相同 | warning 与 CP1 基线持平（89 条全仓）；index.js 697→505 行 |
| 4.1 | `npm run test:unit` | 112 passed / 1 todo | componentMeta.js（141 行）、clipboard.js（99 行）、compose.js（100 行）新建，原样搬移；compose 三处动态 import 命令类保留（ADR-0001）。No test needed：行为由 1.1/1.2 特征测试保护 |
| 4.2 | `npm run lint:check` + `npm run test:unit` | 0 error / 85 warnings / 112 passed | 删除 changeComponentsSizeWithScale、applyPatches、defaultcomponentData 死变量（grep 确认全仓无读取方，导出 setDefaultcomponentData 保留为空操作兼容调用）与 recordSnapshot 默认 recipe 的未使用 draft 参数；warning 89→85 <86 达标 |
| 4.3 | `npm run lint:check` + `npm run test:unit` + 7 个 smoke + `npm run build` + 行数核查 + 导出名对照 | 全部通过 | lint 0 error/85 warnings；单测 112 passed / 1 todo；geometry/ai-validation/persistence/retry/gis-source/mouse-delta/efficiency 全 OK（efficiency 阶段 A 待模型服务恢复补测，与本次重构无关）；build 20.85s 成功；`src/store/` 最大文件 index.js 237 行 <300；导出名 71 键逐一相同、顺序一致 |

## 规格一致性

<`vr-spec-verify` 的汇总表、问题清单和结论。CRITICAL 写明如何修复；WARNING 写明已修复或留待用户确认的理由。检查不可用而改为手工检查时在这里注明。>

## 回归验证

失败项逐个对照测试基线，标明是新增还是历史遗留。

| 类别 | 命令 | 结果 | 新增失败 | 历史遗留 |
|---|---|---|---|---|
| 静态检查 | | | | |
| 单元 | | | | |
| 集成 | | | | |
| 兼容性回归 | | | | |
| 端到端 | | | | |
| 性能与安全 | | | | |

没有运行的类别写明原因。

## 审查

| 意见 | 来源 | 处理 |
|---|---|---|

## QA

<实测的路径和结果。没有浏览器工具时写“未做真实浏览器验证”，并写明用什么代替。>

## 验收条件

对应 `proposal.md` 的验收条件，逐条给出证据。

| 验收条件 | 证据（测试名、命令输出或可观察结果） | 结论 |
|---|---|---|

## 未覆盖的范围

<没有验证到的行为、环境或数据，以及原因。>

## 交付

变更说明：<项目没有 CHANGELOG 时写在这里；有的话写“见 CHANGELOG”。>

| 步骤 | 状态 | 链接或说明 |
|---|---|---|
| 正式规格已同步 | | |
| PR | | |
| 合并 | | |
| 发布 | | |
| 发布后验证 | | |
