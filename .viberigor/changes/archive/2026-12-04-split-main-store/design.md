# Design

## Context

- `useMainStore`（`src/store/index.js`，787 行）被 60 个文件、130 处引用；消费方式两种：`store.xxx` 直接访问（Pinia 自动解包 ref）和 `storeToRefs(store)` 解构（Home.vue:74、Toolbar.vue:164 等 10+ 处）。两者都要求全部状态是**同一个 Pinia store 上的真实 ref**——这排除了"拆成多个独立 defineStore"的方案（storeToRefs 跨 store 解构会失效，devtools 与 store id `'main'` 也会变）。
- store/index.js 顶层 import 了未使用的 `changeComponentsSizeWithScale`、`applyPatches`、`defaultcomponentData`（eslint warning 存量，ADR-0001 Consequences 已记载）；本次拆分顺手删除这三个未使用导入与未使用的 `draft` 参数（纯删除，无行为影响）。
- history 命令文件经 `_getStore()` 动态 import 反向引用 store（ADR-0001 有意保留的运行时循环）；命令文件只调 `store.executeCommand/componentData/componentStyle 相关 action`，facade 不变则循环结构不变。
- archive/ 中无相关 knowledge.md（首个使用该目录的变更）。避免同类问题的做法：本变更按检查点分段提交，每段全量验证，避免"大爆炸"式重构无法回退。

## Goals / Non-Goals

**Goals:**

- 单个 store 文件 <300 行，按能力域内聚。
- `useMainStore` 对外导出名与签名逐一不变，60 个消费文件零改动。
- 行为零变化（见 proposal 保留行为清单）。

**Non-Goals:**

- 不引入 TypeScript。
- 不改 history 命令层的动态 import 循环（ADR-0001）。
- 不改 localStorage 双写迁移（ADR-0002）。
- 不优化 undo/redo 语义或修 isInEdiotr 拼写（拼写是消费端可见标识符，改名会破坏"导出名不变"约束，留作独立任务）。

## Impact Analysis

- **Direct changes**: `src/store/index.js` 重写为 facade（组装 + 返回对象，约 170 行）；新增 `src/store/` 下 8 个域模块文件（见决策 1）。
- **Upstream / downstream and interfaces**: 60 个消费文件零改动。facade 返回对象的每个键名、键的类型（ref/computed/函数）与拆分前一致。`setDefaultcomponentData` 模块级导出留在 index.js（Home.vue 引用）。
- **Existing data and state**: 无持久化结构变化；localStorage 键不变；Pinia store id `'main'` 不变。

## Decisions

**1. 拆分结构：单 Pinia store + 域模块函数，非多 store。**
每个域模块导出一个 `useXxx(deps)` 普通函数，接收显式依赖（共享 ref 与跨域 action），index.js 按依赖顺序组装后统一返回。理由：保持单一 store id、storeToRefs/store.xxx 兼容、ref 身份共享（componentData 被多域读写必须同一实例）。备选"多个 defineStore + 主 store 转发"被否：转发层要么丢 ref 身份要么把转发代码写得比拆分前还长。

文件规划（行数为预估，上限 300）：

| 文件 | 内容 | 预估行数 |
|---|---|---|
| `index.js` | 组装 + 返回对象 + `setDefaultcomponentData` | ~170 |
| `canvasState.js` | editMode/canvasStyleData/isInEdiotr/rightList/isDarkMode/lastScale + 9 个画布方法（aceSetcurComponent 需 componentData、curComponent） | ~110 |
| `componentState.js` | componentData/curComponent/curComponentIndex/isClickComponent + setCurComponent/setShapeStyle/setShapeSingleStyle/setComponentData | ~70 |
| `history.js` | undoStack/redoStack/canUndo/canRedo + executeCommand/recordSnapshot/undo/redo/clearHistory/getHistoryInfo | ~120 |
| `componentActions.js` | 增删改查 10 个 action（含 byId/byIndex 变体） | ~140 |
| `componentMeta.js` | 动画 3 + 事件 2 + 锁定 2 + 图层 4（共同特征：针对 curComponent 的 recordSnapshot 变更） | ~170 |
| `clipboard.js` | copyData/isCut + copy/paste/cut/restorePreCutData/deepCopyHelper | ~95 |
| `compose.js` | compose/decompose/batchDeleteComponent（动态 import 命令类的三处保留原样） | ~100 |
| `editorArea.js` | editor/areaData/getEditor/setAreaData + 右键菜单 3 状态 2 方法 | ~60 |

**2. 域模块依赖显式传参，不搞模块级单例状态。**
`useHistory(componentData, curComponent, setCurComponent)` 这类显式签名。理由：依赖关系在文件头一目了然，测试可直接构造；备选"模块顶层定义 ref"被否——会成为 HMR 与多实例（测试）下的隐性单例，且依赖关系不可见。

**3. 组装顺序固定为依赖序。**
componentState → history → componentActions → canvasState（需 componentState）→ componentMeta（需 history+componentState）→ editorArea（editor/areaData/右键菜单状态，无跨域依赖）→ clipboard（需 history+componentState+componentActions+editorArea 的 menuTop/menuLeft）→ compose（需 history+componentState+editorArea 的 editor/areaData）。顺序在 index.js 内用注释标明；工程评审（2026-12-04）确认 editorArea 必须先于 clipboard/compose 组装。

**4. 拆分前先补特征测试（CP0，先于任何重构）。**
新增 `src/store/__tests__/storeBehavior.spec.js`，覆盖现有测试未保护的保留行为：recordSnapshot 双形态（recipe vs 命令对象）、executeCommand 合并（同描述合并、redoStack 清空）、50 条裁剪、undo 后 curComponent 校正（组件被删→null）、copy/paste/cut/restorePreCutData 链路、图层 top/bottom 边界 toast。理由：架构重构路径要求特征测试先行且在现有代码上通过；这批测试同时是拆分后行为不变的回归网。环境约束（工程评审确认）：vitest 跑在 node 环境（vitest.config.js:8），toast（ElMessage）依赖 document——测试文件里用 `vi.mock('@/utils/toast')` 替换为可断言的 spy，图层边界用例只断言 toast 被调用与栈不变，不渲染 DOM；copy/paste/cut 正常链路不碰 DOM，可直接测。

**5. facade 返回对象保持显式逐项列出，不用展开运算符。**
理由：逐项列出让"导出名不变"可在 code review 与验收时逐一比对（验收条件 2 以拆分前 git 版本清单为对照）；展开运算符会把改名/遗漏静默吞掉。

## Compatibility

- 对外契约（store 导出名、`setDefaultcomponentData`、store id）零变化，无迁移窗口。
- 内部文件结构变化不影响消费端；`import { useMainStore } from '@/store'` 路径不变。

## Regression Scope

- 单测全量（基线 91 passed / 1 todo）；7 个 smoke（重点 persistence、mouse-delta、geometry）；lint:check（0 error，warning ≤86）；build。
- 阶段 5 QA：浏览器主路径走查（proposal 验收 6）。
- 新增特征测试在拆分前后各跑一次，结果一致。

## Rollback

- 纯 git 操作：每个检查点一个提交，任一段异常 `git revert` 到上一检查点；拆分整体在 main 分支本地进行，无远程影响。
- 无数据库/外部状态，无备份需求。

## Checkpoints

- **CP0**：特征测试 `storeBehavior.spec.js` 在未拆分代码上全部通过，单独提交。恢复点：拆分开始前的绿色基线。
- **CP1**：拆状态层（componentState、canvasState、editorArea、index facade 雏形）——全量验证通过后停，等用户确认。
- **CP2**：拆行为层（history、componentActions）——全量验证通过后停，等用户确认。
- **CP3**：拆 componentMeta、clipboard、compose，删除 index.js 未使用导入——全量验证 + 阶段 5 回归与审查。
- 每个检查点提交信息注明 `refactor(store): CP<n>`，可独立 revert。

## Risks / Trade-offs

- [域模块间隐式依赖漏传] → 显式 deps 签名让漏传在模块加载或首个调用即报错；特征测试覆盖每个域至少一条链路。
- [recordSnapshot 双形态判断（isCommand）被遗漏或重复实现] → isCommand 与双形态逻辑只留在 history.js，唯一出口。
- [拆分中误改行为（如 splice 边界）] → 迁移时逐函数原样搬移不改逻辑；diff 审查以"搬运无修改"为准；特征测试兜底。
- [检查点确认打断节奏] → 每段验证命令固定（lint+单测+针对性 smoke），确认轮次控制在 3 次。

## Open Questions

None。
