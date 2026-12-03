import { applyPatches, produceWithPatches, enablePatches } from 'immer'
import SnapshotManager from './SnapshotManager'

enablePatches()

class HistoryManager {
    constructor(options = {}) {
        this.undoStack = []
        this.redoStack = []
        this.maxSize = options.maxSize || 50
        this.snapshotManager = new SnapshotManager()
        this._isUndoRedoing = false
        this._lastRecipe = null
        this._mergeWindow = options.mergeWindow || 500
    }

    async executeCommand(command) {
        if (this._isUndoRedoing) {
            await command.execute()
            return
        }

        const lastCommand = this.undoStack[this.undoStack.length - 1]
    
        if (lastCommand && lastCommand.canMerge && lastCommand.canMerge(command)) {
            lastCommand.merge(command)
        } else {
            await command.execute()
            this.undoStack.push(command)
            this.redoStack = []
            this.trimStack()
        }
    }

    recordSnapshot(patches, inversePatches, description = '状态变更') {
        const snapshot = {
            patches,
            inversePatches,
            description,
            timestamp: Date.now(),
        }
        this.undoStack.push(snapshot)
        this.redoStack = []
        this.trimStack()
    }

    recordSnapshotFromRecipe(state, recipe, description = '状态变更') {
        const { nextState, patches, inversePatches } = this.snapshotManager.createSnapshotFromRecipe(state, recipe)
    
        const lastSnapshot = this.undoStack[this.undoStack.length - 1]
        if (lastSnapshot && this._shouldMerge(lastSnapshot, description)) {
            const mergedInversePatches = [...inversePatches, ...lastSnapshot.inversePatches]
            lastSnapshot.inversePatches = mergedInversePatches
            lastSnapshot.timestamp = Date.now()
            return { nextState, merged: true }
        }
    
        this.recordSnapshot(patches, inversePatches, description)
        return { nextState, merged: false }
    }

    _shouldMerge(lastSnapshot, description) {
        const timeDiff = Date.now() - lastSnapshot.timestamp
        return timeDiff < this._mergeWindow && lastSnapshot.description === description
    }

    undo(currentState) {
        if (this.undoStack.length === 0) return null
    
        const snapshot = this.undoStack.pop()
        const newState = applyPatches(currentState, snapshot.inversePatches)
    
        this.redoStack.push({
            patches: snapshot.inversePatches,
            inversePatches: snapshot.patches,
            description: snapshot.description,
            timestamp: Date.now(),
        })
    
        return newState
    }

    redo(currentState) {
        if (this.redoStack.length === 0) return null
    
        const snapshot = this.redoStack.pop()
        const newState = applyPatches(currentState, snapshot.patches)
    
        this.undoStack.push({
            patches: snapshot.patches,
            inversePatches: snapshot.inversePatches,
            description: snapshot.description,
            timestamp: Date.now(),
        })
    
        return newState
    }

    async legacyUndo() {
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

    async legacyRedo() {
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
