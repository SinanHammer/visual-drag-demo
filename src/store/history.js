import { ref, computed } from 'vue'
import { produceWithPatches } from 'immer'
import { SnapshotCommand } from '@/utils/history'

// 历史记录域：撤销/重做双栈与快照记录；recordSnapshot 双形态判断（isCommand）只保留在本文件
export function useHistory(componentData, curComponent, setCurComponent) {
    const MAX_HISTORY_SIZE = 50
    const undoStack = ref([])
    const redoStack = ref([])

    const canUndo = computed(() => undoStack.value.length > 0)
    const canRedo = computed(() => redoStack.value.length > 0)

    const trimStack = () => {
        if (undoStack.value.length > MAX_HISTORY_SIZE) {
            undoStack.value.shift()
        }
    }

    const isCommand = (obj) => {
        return obj && typeof obj.execute === 'function' && typeof obj.undo === 'function'
    }

    const executeCommand = (command) => {
        const lastSnapshot = undoStack.value[undoStack.value.length - 1]

        if (lastSnapshot && lastSnapshot.command.canMerge(command)) {
            lastSnapshot.command.merge(command)
            lastSnapshot.timestamp = Date.now()
            return
        }

        undoStack.value.push({
            command,
            description: command.description,
            timestamp: Date.now(),
        })
        redoStack.value = []
        trimStack()
    }

    const recordSnapshot = (recipeOrCommand, description = '状态变更') => {
        if (isCommand(recipeOrCommand)) {
            executeCommand(recipeOrCommand)
        } else {
            const recipe = recipeOrCommand || (draft => {})
            const [nextState, patches, inversePatches] = produceWithPatches(componentData.value, recipe)
            componentData.value = nextState

            const command = new SnapshotCommand({
                patches,
                inversePatches,
                description,
            })
            executeCommand(command)
        }
    }

    const undo = async () => {
        if (undoStack.value.length === 0) return

        const snapshot = undoStack.value.pop()
        await snapshot.command.undo()
        redoStack.value.push(snapshot)

        if (curComponent.value) {
            const currentComponent = componentData.value.find(c => c.id === curComponent.value.id)
            if (!currentComponent) {
                setCurComponent({ component: null, index: null })
            } else {
                setCurComponent({
                    component: currentComponent,
                    index: componentData.value.indexOf(currentComponent),
                })
            }
        }
    }

    const redo = async () => {
        if (redoStack.value.length === 0) return

        const snapshot = redoStack.value.pop()
        await snapshot.command.redo()
        undoStack.value.push(snapshot)

        if (curComponent.value) {
            const currentComponent = componentData.value.find(c => c.id === curComponent.value.id)
            if (currentComponent) {
                setCurComponent({
                    component: currentComponent,
                    index: componentData.value.indexOf(currentComponent),
                })
            }
        }
    }

    const clearHistory = () => {
        undoStack.value = []
        redoStack.value = []
    }

    const getHistoryInfo = () => ({
        undoCount: undoStack.value.length,
        redoCount: redoStack.value.length,
        canUndo: canUndo.value,
        canRedo: canRedo.value,
    })

    return {
        undoStack,
        redoStack,
        canUndo,
        canRedo,
        executeCommand,
        recordSnapshot,
        undo,
        redo,
        clearHistory,
        getHistoryInfo,
    }
}
