# Tasks

## 1. CP0：特征测试（拆分前）

- [ ] 1.1 recordSnapshot 双形态与历史栈特征测试
    - Files: src/store/__tests__/storeBehavior.spec.js（新建）
    - Steps: 顶部 `vi.mock('@/utils/toast')` 替换为 spy；用例——recipe 形态应用变更入栈、命令对象形态直接入栈（自建 stub 命令）、同描述连续变更合并为一条、新变更清空 redoStack、50 条上限裁剪、undo 后选中组件被删时选中态清空、undo/redo 往返恢复位置
    - Verify: `npm run test:unit` 在未拆分代码上全绿（含新用例）
    - No test needed: 不适用（本任务就是写测试）
- [ ] 1.2 剪贴板与图层特征测试
    - Files: src/store/__tests__/storeBehavior.spec.js（续写）
    - Steps: 用例——复制后非鼠标路径粘贴新 id 且偏移 10px、鼠标路径粘贴落到菜单位置、剪切后粘贴清空剪贴板、剪切未粘贴时再次复制先恢复原组件、upComponent 在末位时 toast 且顺序不变、topComponent 移到末位且索引同步、未选中时 addAnimation 无操作
    - Verify: `npm run test:unit` 全绿（基线 91+ 新增，0 失败）
    - Depends on: 1.1

## 2. CP1：状态层拆分

- [ ] 2.1 拆 componentState.js
    - Files: src/store/componentState.js（新建）、src/store/index.js（改）
    - Steps: 原样搬移 componentData/curComponent/curComponentIndex/isClickComponent 四个 ref 与 setCurComponent/setShapeStyle/setShapeSingleStyle/setComponentData 到 `useComponentState()`；index.js 改为组装调用，返回对象逐项列出不变
    - Verify: `npm run test:unit` 全绿；`grep -c "export" src/store/componentState.js` 正常导出
    - Depends on: 1.2
    - No test needed: 搬运性重构，行为由 1.1/1.2 特征测试保护
- [ ] 2.2 拆 canvasState.js 与 editorArea.js
    - Files: src/store/canvasState.js、src/store/editorArea.js（新建）、src/store/index.js（改）
    - Steps: 原样搬移编辑器/画布状态 6 ref + 9 方法（aceSetcurComponent 接收 componentState 的 componentData/curComponent）；editor/areaData/menuTop/menuLeft/menuShow + getEditor/setAreaData/showContextMenu/hideContextMenu 到 editorArea
    - Verify: `npm run test:unit` 全绿
    - Depends on: 2.1
    - No test needed: 搬运性重构，行为由特征测试与既有单测保护
- [ ] 2.3 CP1 检查点验证
    - Files: 无新增
    - Steps: 运行验收矩阵（lint、单测、导出名与拆分前 git 版本逐一对照 `git show ab451c2:src/store/index.js` 的返回对象清单）；通过后提交 `refactor(store): CP1 状态层拆分`
    - Verify: `npm run lint:check` 0 error；`npm run test:unit` 全绿；导出名 diff 为空
    - Depends on: 2.2

## 3. CP2：行为层拆分

- [ ] 3.1 拆 history.js
    - Files: src/store/history.js（新建）、src/store/index.js（改）
    - Steps: 原样搬移 undoStack/redoStack/canUndo/canRedo 与 trimStack/isCommand/executeCommand/recordSnapshot/undo/redo/clearHistory/getHistoryInfo 到 `useHistory(componentData, curComponent, setCurComponent)`；isCommand 与双形态判断只留此文件
    - Verify: `npm run test:unit` 全绿（storeBehavior.spec.js 的历史栈用例全部通过）
    - Depends on: 2.3
    - No test needed: 搬运性重构，行为由 1.1 特征测试保护
- [ ] 3.2 拆 componentActions.js
    - Files: src/store/componentActions.js（新建）、src/store/index.js（改）
    - Steps: 原样搬移 addComponent/deleteComponent/updateComponentPosition/updateComponentStyle/getComponentById/getComponentIndexById/deleteComponentById/deleteComponentByIndex/addComponentAtIndex/setComponentIndex 到 `useComponentActions({ componentData, curComponent, curComponentIndex, recordSnapshot })`
    - Verify: `npm run test:unit` 全绿；mainStore.spec.js 4 例通过
    - Depends on: 3.1
    - No test needed: 搬运性重构，行为由既有单测保护
- [ ] 3.3 CP2 检查点验证
    - Files: 无新增
    - Steps: lint + 单测 + test:persistence smoke；提交 `refactor(store): CP2 行为层拆分`
    - Verify: `npm run lint:check` 0 error；`npm run test:unit` 全绿；`npm run test:persistence` 通过
    - Depends on: 3.2

## 4. CP3：收尾与集成

- [ ] 4.1 拆 componentMeta.js、clipboard.js、compose.js
    - Files: src/store/componentMeta.js、src/store/clipboard.js、src/store/compose.js（新建）、src/store/index.js（改）
    - Steps: 原样搬移动画/事件/锁定/图层到 componentMeta；复制粘贴剪切到 clipboard（依赖 recordSnapshot、componentState、componentActions、menuTop/menuLeft）；组合/解组/批量删除到 compose（三处动态 import 命令类原样保留）
    - Verify: `npm run test:unit` 全绿（剪贴板与图层用例通过）
    - Depends on: 3.3
    - No test needed: 搬运性重构，行为由 1.2 特征测试保护
- [ ] 4.2 清理 index.js 未使用导入
    - Files: src/store/index.js
    - Steps: 删除 changeComponentsSizeWithScale、applyPatches、defaultcomponentData 未使用导入与 recordSnapshot 的未使用 `draft` 参数（ADR-0001 Consequences 已记载的存量 warning）；保留 enablePatches/setAutoFreeze 副作用与 setDefaultcomponentData 导出
    - Verify: `npm run lint:check` warning 数 <86；`npm run test:unit` 全绿
    - Depends on: 4.1
- [ ] 4.3 集成检查
    - Files: 无新增
    - Steps: 全量验收矩阵——lint、单测、7 个 smoke、build、行数核查（`wc -l src/store/*.js` 全部 <300）、导出名与拆分前逐一对照；提交 `refactor(store): CP3 收尾`
    - Verify: 全部命令通过；`src/store/` 无文件 ≥300 行；导出名 diff 为空
    - Depends on: 4.2

## 集成检查

- [ ] 4.3 即本变更的端到端验证：全部检查命令一次跑通 + 导出名对照 + 行数上限。浏览器主路径走查归阶段 5 QA，不在此重复。
