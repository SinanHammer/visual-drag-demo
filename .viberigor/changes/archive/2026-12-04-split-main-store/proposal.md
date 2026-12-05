# Proposal

## Why

`src/store/index.js`（787 行）把编辑器状态、撤销/重做、组件操作、动画、组合/解组、复制粘贴、图层、锁定等全部塞进一个 setup 函数，是全项目最大的单文件，也是长期目标（企业级工程化）阶段②的核心重构项。单文件导致修改任一能力都要通读全文，且无法按模块验证。本次拆分后单个 store 文件 <300 行，为后续 AIGenerator 拆分与 store 相关改造建立边界。

## Classification

- **Type**: refactor
- **Level**: L3（复杂度 C4 跨模块——store 被 60 个文件、130 处引用；风险 R2 涉及核心业务链路但不动对外契约。取高者 L3）

## What Changes

- 将 `src/store/index.js` 按能力域拆为多个子 store 文件（建议按现有分区：编辑器/画布状态、组件操作、历史记录（undo/redo/executeCommand/recordSnapshot）、动画、组合/解组、复制粘贴、右键菜单、图层/锁定、区域/编辑器），每个文件 <300 行。
- `useMainStore` 保持为唯一对外入口（facade）：所有现有导出的 state、computed、action 名称与签名完全不变，60 个消费文件（组件、utils、history 命令、测试）零改动。
- 子 store 之间共享状态通过 Pinia 组合（在 useMainStore 内聚合），不改变 Pinia 单一 store id `'main'`，devtools 行为不变。
- 不改变任何运行时行为：undo/redo 合并窗口语义、immer patches 时序、事件触发顺序、localStorage 副作用全部保持。
- **BREAKING**: 无。

## Existing Behavior To Preserve

以下行为以代码与现有测试为准，全部保持不变：

1. undo/redo：命令栈语义、SnapshotCommand 合并（canMerge/merge）、50 条上限、redoStack 清空时机、undo/redo 后 curComponent 校正（index.js:199-235）。
2. `recordSnapshot` 双形态：传命令对象走 executeCommand，传 recipe 走 immer produceWithPatches 包成 SnapshotCommand（index.js:182-197）。
3. 所有组件操作 action 的行为（增删改、按 id/index、动画、事件、层级、锁定、组合/解组、复制粘贴剪切）——现有 mainStore.spec.js 4 例与 commands.spec.js 7 例所测行为为最低标准。
4. store 对外的全部导出名（返回对象 687-786 行的完整清单）与调用方可用形态（`store.xxx`）。
5. `setDefaultcomponentData` 模块级导出与 Home.vue 的 legacy 双写迁移路径（ADR-0002）不受影响。
6. history 命令文件经 `_getStore()` 动态 import 反向引用 store 的运行时循环（ADR-0001）保持不变，本次不"顺手"改静态 import。

注：本次 Capabilities 中的 editor-store 需求是对现状的**补记**（该能力此前无正式规格），以代码和测试的实际行为为准，不引入新行为。

## Acceptance Criteria

1. `src/store/` 下每个文件（含 index.js 与新拆文件）均 <300 行。
2. `useMainStore` 返回的全部导出名与本次拆分前逐一相同（以拆分前 git 版本的返回对象清单为对照），无新增/删除/改名。
3. `npm run test:unit` 全绿（基线 91 passed / 1 todo，不新增失败）。
4. `npm run lint:check` 0 error，warning 数不高于 86。
5. `npm run build` 通过；7 个 smoke 脚本全部通过（undo/redo 与持久化链路未退化）。
6. 浏览器主路径走查：拖入组件 → 移动/改样式 → 复制/粘贴/剪切 → 图层调整 → 锁定 → undo/redo 全程正常（阶段 5 QA 实测）。

## Capabilities

### New Capabilities

- `editor-store`: 编辑器主 store 的能力契约——组件数据与选中态管理、撤销/重做（命令模式）、组件增删改查、动画/事件/层级/锁定操作、组合与解组、复制粘贴剪切、右键菜单与区域选择状态。

### Modified Capabilities

- 无（本次为行为保持的重构，editor-store 为补记的新能力）。

## Impact

- 代码：`src/store/index.js`（拆出 N 个子文件）；60 个消费文件零改动（facade 保证）。
- 风险点：子 store 间的状态共享（componentData/curComponent 被历史、组件操作、图层、锁定等多域读写）；`executeCommand`/`recordSnapshot` 是被 40+ 处调用的公共入口，签名必须原样保留。
- 文档：`architecture.md` 的 store 模块边界与 ADR-0001 中的 store/index.js 行号引用在拆分后需更新（阶段 7 处理）。
- 回退方式：整体单提交序列，按检查点分段，任一段失败可回退到该段起点提交。
