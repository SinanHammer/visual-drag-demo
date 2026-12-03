// 历史记录管理模块导出 - 提供撤销/重做功能的统一入口
export { default as HistoryManager } from './HistoryManager'      // 历史记录管理器
export { default as BaseCommand } from './BaseCommand'          // 命令基类
export { default as SnapshotManager } from './SnapshotManager'  // 快照管理器

// 导出所有命令类
export {
    MoveCommand,
    ResizeCommand,
    RotateCommand,
    AddCommand,
    DeleteCommand,
    StyleCommand,
    LayerCommand,
    GroupCommand,
    CompositeCommand,
    SnapshotCommand,
} from './commands'