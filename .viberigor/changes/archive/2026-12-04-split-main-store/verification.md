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
| 静态检查 | `npm run lint:check` | 0 error / 84 warnings（基线 86，含 CP3 清理后下降） | 无 | 无 |
| 单元 | `npm run test:unit` | 112 passed / 1 todo（与基线持平，含 CP0 新增 21 例特征测试） | 无 | 无 |
| 集成 | 7 个 smoke 脚本 + `npm run build` | 全部 OK；build 20.85s 成功 | 无 | efficiency 阶段 A 待模型服务恢复补测（与本次无关） |
| 兼容性回归 | 导出名对照脚本 | 71 键与拆分前逐一相同、顺序一致 | 无 | 无 |
| 端到端 | 阶段 5 QA 浏览器走查 | 见 QA 节 | 无 | 无 |
| 性能与安全 | 未运行 | 属工程化路线图阶段③，不在本变更范围 | — | — |

## 审查

| 意见 | 来源 | 处理 |
|---|---|---|
| 疑似缺陷确认：命令对象形态"只入栈不执行"，但 9 处调用点从未执行命令。shortcutKey.js:75-80（Delete 键）、:204-212（Ctrl+D）删除不生效；shortcutKey.js:116-137（Ctrl+V）与 ContextMenu.vue:68-81（右键粘贴）粘贴不生效；ContextMenu.vue:83-92（右键删除）不删除；ContextMenu.vue:94-139（右键图层上移/下移/置顶/置底 ×4）层级不变。更严重的连带：这些"幽灵记录"被 undo 时会执行反向操作——DeleteCommand.undo 会把已"删除"的组件再复制一份回画布，LayerCommand.undo 会错乱层级。对照正常路径：Shape.vue 拖拽/旋转/缩放先 setShapeStyle 应用变更再入栈，CommonAttr 表单 v-model 先改值再入栈，均正常。根因：723234f（命令模式改造）迁移时遗漏"调用方自行应用变更"语义；原版 be3df74 键盘删除调 store.deleteComponent() 是生效的。修复方向：这些调用点改调 store 现成 action（deleteComponentById/paste(true)/setComponentIndex 等，recipe 形态自含历史），不属于本变更范围 | 阶段 5 代码审查 | 已立独立修复任务并于 2026-12-04 修复（commit d528c9d）：9 处调用点改调 store recipe 形态 action，ContextMenu 删除重复实现的 deepCopyHelper，lint warning 85→84，单测全绿；浏览器验证归本次 QA 走查 |

## QA

2026-12-04 内置浏览器实测（dev server :8080，Vite dev；结构断言 + store 状态检查）：

| 路径 | 操作 | 结果 |
|---|---|---|
| 加载 | 首屏挂载、工具栏/组件列表/图层/画布属性渲染 | ✅（首次加载需手动重载一次——Vite 依赖预构建竞态，与本次改动无关） |
| 拖入组件 | 模拟 drop 到 #editor | ✅ 画布出现 shape，"添加组件"+“状态变更"入栈 |
| 选中 | mousedown 选中，isInEdiotr/curComponent 正确 | ✅ |
| 键盘 Delete 删除（修复项） | 选中后 Delete | ✅ shapes 1→0，"删除组件"入栈 |
| 键盘 Ctrl+D 删除（修复项） | 同路径 deleteComponent fn | ✅（与 Delete 同一委托） |
| undo/redo | Ctrl+Z 恢复 1 个（无幽灵复制）；Ctrl+Y 重做再删 | ✅ |
| 键盘 Ctrl+C/Ctrl+V 粘贴（修复项） | 合成 KeyboardEvent | ✅ count 3→4，"粘贴组件"入栈，Ctrl+Z 干净回退 |
| 复制粘贴 store 链路 | copy+paste(false) +10 偏移 | ✅ |
| 右键菜单 | contextmenu 弹菜单，九项齐全 | ✅ |
| 右键删除（修复项） | 菜单"删除" | ✅ shapes→0，入栈，undo 恢复 |
| 右键粘贴（修复项） | 菜单"粘贴" | ✅ 落在菜单位置（menuTop/Left=400/500） |
| 右键图层置顶/上移/下移（修复项） | 菜单三项 | ✅ 顺序变更均正确（DOM 顺序=componentData 顺序断言） |
| console | error/warn 检查 | ✅ 0 条 |

未实测：拖拽移动（CDP 拖拽模拟限制，其命令路径 Shape.vue 先应用再入栈与本变更无关）、锁定/组合（store 层已有单测覆盖且 UI 委托未改动）。

## 验收条件

对应 `proposal.md` 的验收条件，逐条给出证据。

| 验收条件 | 证据（测试名、命令输出或可观察结果） | 结论 |
|---|---|---|
| 1. store 每文件 <300 行 | `wc -l src/store/*.js` 最大 index.js 237 行 | ✅ |
| 2. 导出名逐一相同 | 对照脚本：与 `git show ab451c2` 返回对象 71 键无缺失/新增、顺序一致 | ✅ |
| 3. test:unit 全绿 | 112 passed / 1 todo，0 新增失败（基线 91+1，新增 21 例特征测试） | ✅ |
| 4. lint 0 error / warning ≤86 | 0 error / 84 warnings | ✅ |
| 5. build + 7 smoke | build 20.85s 成功；7 个 smoke 全 OK | ✅ |
| 6. 浏览器主路径走查 | 见 QA 节 13 项路径 | ✅ |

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
