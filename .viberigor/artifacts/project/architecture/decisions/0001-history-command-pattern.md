# 撤销/重做采用命令模式 + immer patches，history 层运行时反向引用 store

撤销/重做横跨几十个画布操作，直接在每个 action 里写 undo 逻辑不可维护。现状：变更经 immer `produceWithPatches` 记录为 patch，包成 BaseCommand 子类（Move/Resize/Rotate/Add/Delete/Style/Layer/Group/Compose 等）由 store 自身的 undoStack/redoStack 双栈管理（合并判断在 SnapshotCommand.canMerge）；命令通过回调 store action 或 `applyPatches` 回放。utils/history 与 store 相互引用——store 顶层 import SnapshotCommand，而 13 个命令文件用 `_getStore()` 内 `const { useMainStore } = await import('@/store')` **运行时动态 import** 反向引用 store（SnapshotCommand.js:50、MoveCommand.js:63 等）。

**Considered Options**: 静态 import 会让打包出现加载期循环依赖，最终采用动态 import：保留运行时循环（命令必须能触达 store）但避开模块加载期循环。这条循环是已知且有意保留的，后续拆 store 或重构命令层时应一并设计掉，不要"顺手"改成静态 import。

**Consequences**: 命令文件不能在模块顶层使用 store。undo/redo 曾存在命令栈与 legacyUndo/Redo 两条并存路径（HistoryManager.js），该并行实现（HistoryManager、SnapshotManager、useSnapshot）于 2026-12-04 确认无调用方后整体删除，store 自身的命令栈是唯一实现。store 已于 2026-12-04 拆为 8 个域模块（openspec 变更 split-main-store），运行时动态 import 循环按本决策保留——现收敛在 `src/store/compose.js` 三处（组合/解组/批量删除）与命令文件的 `_getStore()`。
