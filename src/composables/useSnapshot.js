import { produceWithPatches, applyPatches, enablePatches } from 'immer'
import { ref, computed } from 'vue'

enablePatches()

export function useSnapshot(options = {}) {
    const maxSize = options.maxSize || 50
    const mergeWindow = options.mergeWindow || 500
  
    const undoStack = ref([])
    const redoStack = ref([])

    const canUndo = computed(() => undoStack.value.length > 0)
    const canRedo = computed(() => redoStack.value.length > 0)
    const undoCount = computed(() => undoStack.value.length)
    const redoCount = computed(() => redoStack.value.length)

    const recordSnapshot = (patches, inversePatches, description = '状态变更') => {
        const snapshot = {
            patches,
            inversePatches,
            description,
            timestamp: Date.now(),
        }
        undoStack.value.push(snapshot)
        redoStack.value = []
        trimStack()
    }

    const trimStack = () => {
        if (undoStack.value.length > maxSize) {
            undoStack.value.shift()
        }
    }

    const shouldMerge = (lastSnapshot, description) => {
        const timeDiff = Date.now() - lastSnapshot.timestamp
        return timeDiff < mergeWindow && lastSnapshot.description === description
    }

    const updateState = (currentState, recipe, description = '状态变更') => {
        const [nextState, patches, inversePatches] = produceWithPatches(currentState, recipe)
    
        const lastSnapshot = undoStack.value[undoStack.value.length - 1]
        if (lastSnapshot && shouldMerge(lastSnapshot, description)) {
            lastSnapshot.inversePatches = [...inversePatches, ...lastSnapshot.inversePatches]
            lastSnapshot.timestamp = Date.now()
            return { nextState, merged: true }
        }
    
        recordSnapshot(patches, inversePatches, description)
        return { nextState, merged: false }
    }

    const undo = (currentState) => {
        if (undoStack.value.length === 0) return null
    
        const snapshot = undoStack.value.pop()
        const newState = applyPatches(currentState, snapshot.inversePatches)
    
        redoStack.value.push({
            patches: snapshot.inversePatches,
            inversePatches: snapshot.patches,
            description: snapshot.description,
            timestamp: Date.now(),
        })
    
        return newState
    }

    const redo = (currentState) => {
        if (redoStack.value.length === 0) return null
    
        const snapshot = redoStack.value.pop()
        const newState = applyPatches(currentState, snapshot.patches)
    
        undoStack.value.push({
            patches: snapshot.patches,
            inversePatches: snapshot.inversePatches,
            description: snapshot.description,
            timestamp: Date.now(),
        })
    
        return newState
    }

    const clear = () => {
        undoStack.value = []
        redoStack.value = []
    }

    const getHistoryInfo = () => ({
        undoCount: undoCount.value,
        redoCount: redoCount.value,
        canUndo: canUndo.value,
        canRedo: canRedo.value,
    })

    return {
        undoStack,
        redoStack,
        canUndo,
        canRedo,
        undoCount,
        redoCount,
        recordSnapshot,
        updateState,
        undo,
        redo,
        clear,
        getHistoryInfo,
    }
}

export default useSnapshot
