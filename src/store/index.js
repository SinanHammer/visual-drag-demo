import { defineStore } from 'pinia'
import { ref } from 'vue'
import { swap, deepCopy } from '@/utils/utils'
import toast from '@/utils/toast'
import generateID from '@/utils/generateID'
import eventBus from '@/utils/eventBus'
import decomposeComponent from '@/utils/decomposeComponent'
import { commonStyle, commonAttr } from '@/custom-component/component-list'
import { createGroupStyle } from '@/utils/style'
import changeComponentsSizeWithScale from '@/utils/changeComponentsSizeWithScale'
import { applyPatches, enablePatches, setAutoFreeze } from 'immer'
import { useComponentState } from './componentState'
import { useCanvasState } from './canvasState'
import { useEditorArea } from './editorArea'
import { useHistory } from './history'
import { useComponentActions } from './componentActions'

enablePatches()
setAutoFreeze(false)

let defaultcomponentData = []

export function setDefaultcomponentData(data = []) {
    defaultcomponentData = data
}

export const useMainStore = defineStore('main', () => {
    // ==================== 域模块组装（依赖序） ====================
    // 1. componentState：组件数据与选中态
    const {
        componentData,
        curComponent,
        curComponentIndex,
        isClickComponent,
        setCurComponent,
        setShapeStyle,
        setShapeSingleStyle,
        setComponentData,
    } = useComponentState()

    // 2. history：撤销/重做（依赖 componentState）
    const {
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
    } = useHistory(componentData, curComponent, setCurComponent)

    // 3. componentActions：组件增删改查（依赖 history.recordSnapshot）
    const {
        addComponent,
        deleteComponent,
        updateComponentPosition,
        updateComponentStyle,
        getComponentById,
        getComponentIndexById,
        deleteComponentById,
        deleteComponentByIndex,
        addComponentAtIndex,
        setComponentIndex,
    } = useComponentActions({ componentData, curComponent, curComponentIndex, recordSnapshot })

    // 4. canvasState：编辑器/画布模式（依赖 componentState）
    const {
        editMode,
        canvasStyleData,
        isInEdiotr,
        rightList,
        isDarkMode,
        lastScale,
        aceSetCanvasData,
        setLastScale,
        aceSetcurComponent,
        setClickComponentStatus,
        isShowRightList,
        toggleDarkMode,
        setEditMode,
        setInEditorStatus,
        setCanvasStyle,
    } = useCanvasState({ componentData, curComponent, isClickComponent })

    // 5. editorArea：编辑器/区域/右键菜单（无跨域依赖）
    const {
        areaData,
        editor,
        menuTop,
        menuLeft,
        menuShow,
        getEditor,
        setAreaData,
        showContextMenu,
        hideContextMenu,
    } = useEditorArea()

    // ==================== 复制粘贴状态 ====================
    const copyData = ref(null)
    const isCut = ref(false)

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
