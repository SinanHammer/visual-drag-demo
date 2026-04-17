// 导出所有命令类 - 提供统一的命令接口

// 简单操作 Command（直接存储状态差异）
export { default as MoveCommand } from './MoveCommand'      // 移动组件命令
export { default as ResizeCommand } from './ResizeCommand'  // 调整大小命令
export { default as RotateCommand } from './RotateCommand'  // 旋转组件命令
export { default as AddCommand } from './AddCommand'        // 添加组件命令
export { default as DeleteCommand } from './DeleteCommand'  // 删除组件命令
export { default as StyleCommand } from './StyleCommand'    // 样式修改命令
export { default as LayerCommand } from './LayerCommand'    // 图层调整命令

// 复杂操作 Command（增量快照）
export { default as ComposeCommand } from './ComposeCommand'        // 组合组件命令
export { default as DecomposeCommand } from './DecomposeCommand'    // 解组组件命令
export { default as BatchDeleteCommand } from './BatchDeleteCommand' // 批量删除命令

// 其他命令
export { default as GroupCommand } from './GroupCommand'            // 分组命令
export { default as CompositeCommand } from './CompositeCommand'    // 批量命令
export { default as SnapshotCommand } from './SnapshotCommand'      // 快照命令（Immer patches）