import { defineStore } from 'pinia'
import { enablePatches, setAutoFreeze } from 'immer'
import { useComponentState } from './componentState'
import { useCanvasState } from './canvasState'
import { useEditorArea } from './editorArea'
import { useHistory } from './history'
import { useComponentActions } from './componentActions'
import { useComponentMeta } from './componentMeta'
import { useClipboard } from './clipboard'
import { useCompose } from './compose'

enablePatches()
setAutoFreeze(false)

// 原 defaultcomponentData 模块变量已无读取方，保留导出签名兼容既有调用
export function setDefaultcomponentData() {}

export const useMainStore = defineStore('main', () => {
    // ==================== 域模块组装（依赖序，见 design.md 决策 3） ====================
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
        isInEditor,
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

    // 6. componentMeta：动画/事件/锁定/图层（依赖 componentState + history）
    const {
        addAnimation,
        removeAnimation,
        alterAnimation,
        addEvent,
        removeEvent,
        upComponent,
        downComponent,
        topComponent,
        bottomComponent,
        lock,
        unlock,
    } = useComponentMeta({ componentData, curComponent, curComponentIndex, recordSnapshot })

    // 7. clipboard：复制粘贴剪切（依赖 componentState + componentActions + editorArea）
    const {
        copyData,
        isCut,
        copy,
        paste,
        cut,
    } = useClipboard({
        curComponent,
        curComponentIndex,
        recordSnapshot,
        addComponent,
        deleteComponent,
        menuTop,
        menuLeft,
    })

    // 8. compose：组合/解组/批量删除（依赖 history + componentState + editorArea）
    const {
        compose,
        batchDeleteComponent,
        decompose,
    } = useCompose({
        componentData,
        curComponent,
        setCurComponent,
        executeCommand,
        areaData,
        editor,
    })

    // ==================== 返回值（导出名与拆分前逐一相同，见 proposal 验收 2） ====================
    return {
        // 状态
        editMode,
        canvasStyleData,
        isInEditor,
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
