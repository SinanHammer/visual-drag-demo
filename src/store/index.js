import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { swap, deepCopy } from '@/utils/utils'
import toast from '@/utils/toast'
import generateID from '@/utils/generateID'
import eventBus from '@/utils/eventBus'
import decomposeComponent from '@/utils/decomposeComponent'
import { $ } from '@/utils/utils'
import { commonStyle, commonAttr } from '@/custom-component/component-list'
import { createGroupStyle } from '@/utils/style'
import changeComponentsSizeWithScale from '@/utils/changeComponentsSizeWithScale'
import { produceWithPatches, applyPatches, enablePatches, setAutoFreeze } from 'immer'
import { SnapshotCommand } from '@/utils/history'

enablePatches()
setAutoFreeze(false)

let defaultcomponentData = []

export function setDefaultcomponentData(data = []) {
    defaultcomponentData = data
}

export const useMainStore = defineStore('main', () => {
    // ==================== 编辑器状态 ====================
    const editMode = ref('edit')

    const canvasStyleData = ref({
        width: 1200,
        height: 740,
        scale: 100,
        color: '#000',
        opacity: 1,
        background: '#fff',
        fontSize: 14,
    })

    const isInEdiotr = ref(false)

    // ==================== 组件状态 ====================
    const componentData = ref([])

    const curComponent = ref(null)

    const curComponentIndex = ref(null)

    const isClickComponent = ref(false)

    const rightList = ref(true)

    const isDarkMode = ref(false)

    const lastScale = ref(100)

    // ==================== 历史记录状态 ====================
    const MAX_HISTORY_SIZE = 50
    const undoStack = ref([])
    const redoStack = ref([])

    const canUndo = computed(() => undoStack.value.length > 0)
    const canRedo = computed(() => redoStack.value.length > 0)

    // ==================== 区域选择状态 ====================
    const areaData = ref({
        style: { top: 0, left: 0, width: 0, height: 0 },
        components: [],
    })

    const editor = ref(null)

    // ==================== 右键菜单状态 ====================
    const menuTop = ref(0)
    const menuLeft = ref(0)
    const menuShow = ref(false)

    // ==================== 复制粘贴状态 ====================
    const copyData = ref(null)
    const isCut = ref(false)

    // ==================== 画布相关方法 ====================

    const aceSetCanvasData = (value) => {
        canvasStyleData.value = value
    }

    const setLastScale = (value) => {
        lastScale.value = value
    }

    const aceSetcurComponent = (value) => {
        for (let i = 0; i < componentData.value.length; i++) {
            if (componentData.value[i].id === value.id) {
                componentData.value.splice(i, 1)
            }
        }
        componentData.value.push(value)
        curComponent.value = value
    }

    const setClickComponentStatus = (status) => {
        isClickComponent.value = status
    }

    const isShowRightList = () => {
        rightList.value = !rightList.value
    }

    const toggleDarkMode = (status) => {
        isDarkMode.value = status
        canvasStyleData.value.background = status ? '#817f7f' : '#fff'
        localStorage.setItem('isDarkMode', JSON.stringify(isDarkMode.value))
    }

    const setEditMode = (mode) => {
        editMode.value = mode
    }

    const setInEditorStatus = (status) => {
        isInEdiotr.value = status
    }

    const setCanvasStyle = (style) => {
        canvasStyleData.value = style
    }

    // ==================== 组件操作方法 ====================

    const setCurComponent = ({ component, index }) => {
        curComponent.value = component
        curComponentIndex.value = index
    }

    const setShapeStyle = ({ top, left, width, height, rotate, padding }) => {
        if (!curComponent.value) return
        if (top !== undefined) curComponent.value.style.top = Math.round(top)
        if (left !== undefined) curComponent.value.style.left = Math.round(left)
        if (width) curComponent.value.style.width = Math.round(width)
        if (padding) curComponent.value.style.padding = Math.round(padding)
        if (height) curComponent.value.style.height = Math.round(height)
        if (rotate) curComponent.value.style.rotate = Math.round(rotate)
    }

    const setShapeSingleStyle = ({ key, value }) => {
        if (!curComponent.value) return
        curComponent.value.style[key] = value
    }

    const setComponentData = (data = []) => {
        componentData.value = data
    }

    // ==================== 历史记录方法（纯 Command 模式） ====================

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

    // ==================== 组件操作方法（带快照记录） ====================

    const addComponent = ({ component, index }) => {
        recordSnapshot(draft => {
            if (index !== undefined) {
                draft.splice(index, 0, component)
            } else {
                draft.push(component)
            }
        }, '添加组件')
    }

    const deleteComponent = (index) => {
        if (index === undefined) {
            index = curComponentIndex.value
        }

        if (index == curComponentIndex.value) {
            curComponentIndex.value = null
            curComponent.value = null
        }

        if (/\d/.test(index)) {
            recordSnapshot(draft => {
                draft.splice(index, 1)
            }, '删除组件')
        }
    }

    const updateComponentPosition = (componentId, position) => {
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === componentId)
            if (component) {
                if (position.top !== undefined) component.style.top = Math.round(position.top)
                if (position.left !== undefined) component.style.left = Math.round(position.left)
            }
        }, '移动组件')
    }

    const updateComponentStyle = (componentId, style) => {
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === componentId)
            if (component) {
                Object.keys(style).forEach(key => {
                    if (style[key] !== undefined) {
                        component.style[key] = Math.round(style[key])
                    }
                })
            }
        }, '修改样式')
    }

    const getComponentById = (componentId) => {
        return componentData.value.find(c => c.id === componentId)
    }

    const getComponentIndexById = (componentId) => {
        return componentData.value.findIndex(c => c.id === componentId)
    }

    const deleteComponentById = (componentId) => {
        const index = componentData.value.findIndex(c => c.id === componentId)
        if (index !== -1) {
            recordSnapshot(draft => {
                const idx = draft.findIndex(c => c.id === componentId)
                if (idx !== -1) {
                    draft.splice(idx, 1)
                }
            }, '删除组件')
            if (curComponent.value && curComponent.value.id === componentId) {
                curComponent.value = null
                curComponentIndex.value = null
            }
        }
    }

    const deleteComponentByIndex = (index) => {
        if (index >= 0 && index < componentData.value.length) {
            recordSnapshot(draft => {
                draft.splice(index, 1)
            }, '删除组件')
            if (curComponentIndex.value === index) {
                curComponent.value = null
                curComponentIndex.value = null
            } else if (curComponentIndex.value > index) {
                curComponentIndex.value--
            }
        }
    }

    const addComponentAtIndex = ({ component, index }) => {
        recordSnapshot(draft => {
            if (index !== undefined && index >= 0) {
                draft.splice(index, 0, component)
            } else {
                draft.push(component)
            }
        }, '添加组件')
    }

    const setComponentIndex = (componentId, newIndex) => {
        const currentIndex = componentData.value.findIndex(c => c.id === componentId)
        if (currentIndex !== -1 && newIndex >= 0 && newIndex < componentData.value.length) {
            recordSnapshot(draft => {
                const idx = draft.findIndex(c => c.id === componentId)
                if (idx !== -1) {
                    const [comp] = draft.splice(idx, 1)
                    draft.splice(newIndex, 0, comp)
                }
            }, '调整层级')
            if (curComponent.value && curComponent.value.id === componentId) {
                curComponentIndex.value = newIndex
            }
        }
    }

    // ==================== 动画方法 ====================

    const addAnimation = (animation) => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.animations.push(animation)
            }
        }, '添加动画')
    }

    const removeAnimation = (index) => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.animations.splice(index, 1)
            }
        }, '移除动画')
    }

    const alterAnimation = ({ index, data = {} }) => {
        if (!curComponent.value || typeof index !== 'number') return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component && component.animations[index]) {
                component.animations[index] = { ...component.animations[index], ...data }
            }
        }, '修改动画')
    }

    // ==================== 编辑器/区域方法 ====================

    const getEditor = () => {
        editor.value = $('#editor')
    }

    const setAreaData = (data) => {
        areaData.value = data
    }

    // ==================== 组合/解组方法 ====================

    const compose = async () => {
        const components = []
        areaData.value.components.forEach(component => {
            if (component.component != 'Group') {
                components.push(component)
            } else {
                const parentStyle = { ...component.style }
                const subComponents = component.propValue
                const editorRect = editor.value.getBoundingClientRect()
                subComponents.forEach(comp => {
                    decomposeComponent(comp, editorRect, parentStyle)
                })
                components.push(...component.propValue)
            }
        })

        const groupComponent = {
            id: generateID(),
            component: 'Group',
            label: '组合',
            icon: 'zuhe',
            ...commonAttr,
            style: {
                ...commonStyle,
                ...areaData.value.style,
            },
            propValue: components,
        }

        createGroupStyle(groupComponent)

        const { ComposeCommand } = await import('@/utils/history')
        const { command, nextState } = await ComposeCommand.create(
            componentData.value,
            areaData.value.components,
            groupComponent,
        )
        componentData.value = nextState
        executeCommand(command)

        eventBus.emit('hideArea')

        setCurComponent({
            component: componentData.value[componentData.value.length - 1],
            index: componentData.value.length - 1,
        })

        areaData.value.components = []
    }

    const batchDeleteComponent = async (deleteData) => {
        const idsToDelete = deleteData.map(c => c.id)
        
        const { BatchDeleteCommand } = await import('@/utils/history')
        const { command, nextState } = BatchDeleteCommand.create(
            componentData.value,
            idsToDelete,
        )
        componentData.value = nextState
        executeCommand(command)
    }

    const decompose = async () => {
        if (!curComponent.value || curComponent.value.component !== 'Group') return
        
        const parentStyle = { ...curComponent.value.style }
        const components = curComponent.value.propValue
        const editorRect = editor.value.getBoundingClientRect()
        const groupId = curComponent.value.id

        const newComponents = []
        components.forEach(component => {
            decomposeComponent(component, editorRect, parentStyle)
            newComponents.push(component)
        })

        const { DecomposeCommand } = await import('@/utils/history')
        const { command, nextState } = DecomposeCommand.create(
            componentData.value,
            groupId,
            newComponents,
        )
        componentData.value = nextState
        executeCommand(command)
    }

    // ==================== 右键菜单方法 ====================

    const showContextMenu = ({ top, left }) => {
        menuShow.value = true
        menuTop.value = top
        menuLeft.value = left
    }

    const hideContextMenu = () => {
        menuShow.value = false
    }

    // ==================== 复制粘贴剪切方法 ====================

    const copy = () => {
        if (!curComponent.value) {
            toast('请选择组件')
            return
        }
        restorePreCutData()
        copyData.value = {
            data: deepCopy(curComponent.value),
            index: curComponentIndex.value,
        }
        isCut.value = false
    }

    const paste = (isMouse) => {
        if (!copyData.value) {
            toast('请选择组件')
            return
        }

        const data = deepCopy(copyData.value.data)
        data.id = generateID()

        if (isMouse) {
            data.style.top = menuTop.value
            data.style.left = menuLeft.value
        } else {
            data.style.top += 10
            data.style.left += 10
        }

        if (data.component === 'Group') {
            data.propValue.forEach((component, i) => {
                data.propValue[i] = deepCopyHelper(component)
            })
        }

        recordSnapshot(draft => {
            draft.push(data)
        }, '粘贴组件')

        if (isCut.value) {
            copyData.value = null
        }
    }

    const cut = () => {
        if (!curComponent.value) {
            toast('请选择组件')
            return
        }
        restorePreCutData()
        copyData.value = {
            data: deepCopy(curComponent.value),
            index: curComponentIndex.value,
        }
        deleteComponent()
        isCut.value = true
    }

    const restorePreCutData = () => {
        if (isCut.value && copyData.value) {
            const data = deepCopy(copyData.value.data)
            const index = copyData.value.index
            addComponent({ component: data, index })
            if (curComponentIndex.value >= index) {
                curComponentIndex.value++
            }
        }
    }

    const deepCopyHelper = (data) => {
        const result = deepCopy(data)
        result.id = generateID()
        if (result.component === 'Group') {
            result.propValue.forEach((component, i) => {
                result.propValue[i] = deepCopyHelper(component)
            })
        }
        return result
    }

    // ==================== 事件方法 ====================

    const addEvent = ({ event, param }) => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.events[event] = param
            }
        }, '添加事件')
    }

    const removeEvent = (event) => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                delete component.events[event]
            }
        }, '移除事件')
    }

    // ==================== 层级调整方法 ====================

    const upComponent = () => {
        if (curComponentIndex.value < componentData.value.length - 1) {
            const idx = curComponentIndex.value
            recordSnapshot(draft => {
                swap(draft, idx, idx + 1)
            }, '上移图层')
            curComponentIndex.value = idx + 1
        } else {
            toast('已经到顶了')
        }
    }

    const downComponent = () => {
        if (curComponentIndex.value > 0) {
            const idx = curComponentIndex.value
            recordSnapshot(draft => {
                swap(draft, idx, idx - 1)
            }, '下移图层')
            curComponentIndex.value = idx - 1
        } else {
            toast('已经到底了')
        }
    }

    const topComponent = () => {
        if (curComponentIndex.value < componentData.value.length - 1) {
            const idx = curComponentIndex.value
            const comp = curComponent.value
            recordSnapshot(draft => {
                draft.splice(idx, 1)
                draft.push(comp)
            }, '置顶图层')
            curComponentIndex.value = componentData.value.length - 1
        } else {
            toast('已经到顶了')
        }
    }

    const bottomComponent = () => {
        if (curComponentIndex.value > 0) {
            const idx = curComponentIndex.value
            const comp = curComponent.value
            recordSnapshot(draft => {
                draft.splice(idx, 1)
                draft.unshift(comp)
            }, '置底图层')
            curComponentIndex.value = 0
        } else {
            toast('已经到底了')
        }
    }

    // ==================== 锁定方法 ====================

    const lock = () => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.isLock = true
            }
        }, '锁定组件')
    }

    const unlock = () => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.isLock = false
            }
        }, '解锁组件')
    }

    // ==================== 返回值 ====================
    return {
        // 状态
        editMode,
        canvasStyleData,
        isInEdiotr,
        componentData,
        curComponent,
        curComponentIndex,
        isClickComponent,
        rightList,
        isDarkMode,
        lastScale,
        areaData,
        editor,
        menuTop,
        menuLeft,
        menuShow,
        copyData,
        isCut,

        // 画布相关方法
        aceSetCanvasData,
        setLastScale,
        aceSetcurComponent,
        setClickComponentStatus,
        isShowRightList,
        toggleDarkMode,
        setEditMode,
        setInEditorStatus,
        setCanvasStyle,

        // 组件操作方法
        setCurComponent,
        setShapeStyle,
        setShapeSingleStyle,
        setComponentData,
        addComponent,
        deleteComponent,

        // 历史记录方法（纯 Command 模式）
        undo,
        redo,
        executeCommand,
        recordSnapshot,
        clearHistory,
        getHistoryInfo,
        canUndo,
        canRedo,
        undoStack,
        redoStack,

        // 组件操作方法（带ID/Index）
        updateComponentPosition,
        updateComponentStyle,
        getComponentById,
        getComponentIndexById,
        deleteComponentById,
        deleteComponentByIndex,
        addComponentAtIndex,
        setComponentIndex,

        // 动画方法
        addAnimation,
        removeAnimation,
        alterAnimation,

        // 编辑器/区域方法
        getEditor,
        setAreaData,

        // 组合/解组方法
        compose,
        batchDeleteComponent,
        decompose,

        // 右键菜单方法
        showContextMenu,
        hideContextMenu,

        // 复制粘贴剪切方法
        copy,
        paste,
        cut,

        // 事件方法
        addEvent,
        removeEvent,

        // 层级调整方法
        upComponent,
        downComponent,
        topComponent,
        bottomComponent,

        // 锁定方法
        lock,
        unlock,
    }
})
