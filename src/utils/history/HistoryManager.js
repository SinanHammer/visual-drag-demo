import SnapshotManager from './SnapshotManager'

class HistoryManager {
  constructor(options = {}) {
    this.undoStack = []
    this.redoStack = []
    this.maxSize = options.maxSize || 50
    this.snapshotManager = new SnapshotManager()
    this._isUndoRedoing = false
  }

  executeCommand(command) {
    if (this._isUndoRedoing) {
      command.execute()
      return
    }

    const lastCommand = this.undoStack[this.undoStack.length - 1]
    
    if (lastCommand && lastCommand.canMerge && lastCommand.canMerge(command)) {
      lastCommand.merge(command)
    } else {
      command.execute()
      this.undoStack.push(command)
      this.redoStack = []
      this.trimStack()
    }
  }

  undo() {
    if (this.undoStack.length === 0) {
      return false
    }

    this._isUndoRedoing = true
    try {
      const command = this.undoStack.pop()
      command.undo()
      this.redoStack.push(command)
      return true
    } finally {
      this._isUndoRedoing = false
    }
  }

  redo() {
    if (this.redoStack.length === 0) {
      return false
    }

    this._isUndoRedoing = true
    try {
      const command = this.redoStack.pop()
      command.redo()
      this.undoStack.push(command)
      return true
    } finally {
      this._isUndoRedoing = false
    }
  }

  canUndo() {
    return this.undoStack.length > 0
  }

  canRedo() {
    return this.redoStack.length > 0
  }

  clear() {
    this.undoStack = []
    this.redoStack = []
    this.snapshotManager.clear()
  }

  trimStack() {
    if (this.undoStack.length > this.maxSize) {
      this.undoStack.shift()
    }
  }

  getHistoryInfo() {
    return {
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
    }
  }

  getUndoStack() {
    return [...this.undoStack]
  }

  getRedoStack() {
    return [...this.redoStack]
  }
}

export default HistoryManager
