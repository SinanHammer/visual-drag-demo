import SnapshotManager from './SnapshotManager'

/**
 * 历史记录管理器 - 管理编辑器的撤销/重做操作
 * 使用命令模式，支持命令合并和栈大小限制
 */
class HistoryManager {
  constructor(options = {}) {
    this.undoStack = []              // 撤销栈
    this.redoStack = []              // 重做栈
    this.maxSize = options.maxSize || 50  // 最大栈容量
    this.snapshotManager = new SnapshotManager()  // 快照管理器
    this._isUndoRedoing = false      // 是否正在执行撤销/重做
  }

  /**
   * 执行命令 - 将命令压入撤销栈，并清空重做栈
   * @param command - 要执行的命令
   */
  async executeCommand(command) {
    if (this._isUndoRedoing) {
      await command.execute()
      return
    }

    const lastCommand = this.undoStack[this.undoStack.length - 1]
    
    // 如果可以合并，则合并命令（避免连续移动操作产生多条记录）
    if (lastCommand && lastCommand.canMerge && lastCommand.canMerge(command)) {
      lastCommand.merge(command)
    } else {
      await command.execute()
      this.undoStack.push(command)
      this.redoStack = []
      this.trimStack()
    }
  }

  /**
   * 撤销操作 - 从撤销栈弹出命令并执行其 undo
   * @returns 是否撤销成功
   */
  async undo() {
    if (this.undoStack.length === 0) {
      return false
    }

    this._isUndoRedoing = true
    try {
      const command = this.undoStack.pop()
      await command.undo()
      this.redoStack.push(command)
      return true
    } finally {
      this._isUndoRedoing = false
    }
  }

  /**
   * 重做操作 - 从重做栈弹出命令并执行其 redo
   * @returns 是否重做成功
   */
  async redo() {
    if (this.redoStack.length === 0) {
      return false
    }

    this._isUndoRedoing = true
    try {
      const command = this.redoStack.pop()
      await command.redo()
      this.undoStack.push(command)
      return true
    } finally {
      this._isUndoRedoing = false
    }
  }

  /**
   * 判断是否可以撤销
   * @returns 是否有可撤销的操作
   */
  canUndo() {
    return this.undoStack.length > 0
  }

  /**
   * 判断是否可以重做
   * @returns 是否有可重做的操作
   */
  canRedo() {
    return this.redoStack.length > 0
  }

  /**
   * 清空所有历史记录
   */
  clear() {
    this.undoStack = []
    this.redoStack = []
    this.snapshotManager.clear()
  }

  /**
   * 裁剪栈 - 当栈超过最大容量时移除最旧的命令
   */
  trimStack() {
    if (this.undoStack.length > this.maxSize) {
      this.undoStack.shift()
    }
  }

  /**
   * 获取历史记录信息
   * @returns 包含撤销/重做计数和状态的对象
   */
  getHistoryInfo() {
    return {
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
    }
  }

  /**
   * 获取撤销栈副本
   * @returns 撤销栈数组
   */
  getUndoStack() {
    return [...this.undoStack]
  }

  /**
   * 获取重做栈副本
   * @returns 重做栈数组
   */
  getRedoStack() {
    return [...this.redoStack]
  }
}

export default HistoryManager