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
import { HistoryManager, CompositeCommand } from '@/utils/history'

// 默认组件数据
let defaultcomponentData = []

/**
 * 设置默认组件数据
 * @param {Array} data - 组件数据数组
 */
export function setDefaultcomponentData(data = []) {
    defaultcomponentData = data
}

/**
 * 主状态管理Store
 * 管理可视化编辑器的所有状态，包括组件、画布、历史记录等
 */
export const useMainStore = defineStore('main', () => {
    // ==================== 编辑器状态 ====================
    /** 当前编辑模式：'edit' 编辑模式 / 'preview' 预览模式 */
    const editMode = ref('edit')

    /** 画布样式数据 */
    const canvasStyleData = ref({
        width: 1200,
        height: 740,
        scale: 100,
        color: '#000',
        opacity: 1,
        background: '#fff',
        fontSize: 14,
    })

    /** 是否在编辑器内部 */
    const isInEdiotr = ref(false)

    // ==================== 组件状态 ====================
    /** 所有组件数据数组 */
    const componentData = ref([])

    /** 当前选中的组件 */
    const curComponent = ref(null)

    /** 当前选中组件的索引 */
    const curComponentIndex = ref(null)

    /** 是否点击了组件（用于区分点击画布和点击组件） */
    const isClickComponent = ref(false)

    /** 右侧属性面板是否显示 */
    const rightList = ref(true)

    /** 是否暗黑模式 */
    const isDarkMode = ref(false)

    /** 上一次的缩放比例 */
    const lastScale = ref(100)

    // ==================== 历史记录状态 ====================
    /** 快照数据数组（用于撤销/重做） */
    const snapshotData = ref([])

    /** 当前快照索引 */
    const snapshotIndex = ref(-1)

    /** 历史记录管理器实例 */
    const historyManager = new HistoryManager({ maxSize: 50 })

    /** 是否使用历史模式 */
    const useHistoryMode = ref(true)

    // ==================== 区域选择状态 ====================
    /** 区域选择数据（框选多个组件时使用） */
    const areaData = ref({
        style: { top: 0, left: 0, width: 0, height: 0 },
        components: [],
    })

    /** 编辑器DOM引用 */
    const editor = ref(null)

    // ==================== 右键菜单状态 ====================
    /** 右键菜单顶部位置 */
    const menuTop = ref(0)

    /** 右键菜单左侧位置 */
    const menuLeft = ref(0)

    /** 右键菜单是否显示 */
    const menuShow = ref(false)

    // ==================== 复制粘贴状态 ====================
    /** 复制的数据 */
    const copyData = ref(null)

    /** 是否为剪切操作 */
    const isCut = ref(false)

    // ==================== 画布相关方法 ====================

    /**
     * 设置画布数据（ACE编辑器使用）
     * @param {*} value - 画布样式数据
     */
    const aceSetCanvasData = (value) => {
        canvasStyleData.value = value
    }

    /**
     * 设置上一次的缩放比例
     * @param {number} value - 缩放比例值
     */
    const setLastScale = (value) => {
        lastScale.value = value
    }

    /**
     * 设置当前组件（ACE编辑器使用）
     * 先移除已有相同id的组件，再添加新组件
     * @param {*} value - 组件数据
     */
    const aceSetcurComponent = (value) => {
        for (let i = 0; i < componentData.value.length; i++) {
            if (componentData.value[i].id === value.id) {
                componentData.value.splice(i, 1)
            }
        }
        componentData.value.push(value)
        curComponent.value = value
    }

    /**
     * 设置点击组件状态
     * @param {boolean} status - 点击状态
     */
    const setClickComponentStatus = (status) => {
        isClickComponent.value = status
    }

    /**
     * 切换右侧属性面板显示/隐藏
     */
    const isShowRightList = () => {
        rightList.value = !rightList.value
    }

    /**
     * 切换暗黑模式
     * @param {boolean} status - 暗黑模式状态
     */
    const toggleDarkMode = (status) => {
        isDarkMode.value = status
        canvasStyleData.value.background = status ? '#817f7f' : '#fff'
        localStorage.setItem('isDarkMode', JSON.stringify(isDarkMode.value))
    }

    /**
     * 设置编辑模式
     * @param {string} mode - 编辑模式
     */
    const setEditMode = (mode) => {
        editMode.value = mode
    }

    /**
     * 设置是否在编辑器内部状态
     * @param {boolean} status - 状态值
     */
    const setInEditorStatus = (status) => {
        isInEdiotr.value = status
    }

    /**
     * 设置画布样式
     * @param {*} style - 样式对象
     */
    const setCanvasStyle = (style) => {
        canvasStyleData.value = style
    }

    // ==================== 组件操作方法 ====================

    /**
     * 设置当前选中的组件
     * @param {Object} params - 参数对象
     * @param {*} params.component - 组件数据
     * @param {number} params.index - 组件索引
     */
    const setCurComponent = ({ component, index }) => {
        curComponent.value = component
        curComponentIndex.value = index
    }

    /**
     * 设置组件形状样式（位置、大小、旋转等）
     * @param {Object} params - 样式参数
     */
    const setShapeStyle = ({ top, left, width, height, rotate, padding }) => {
        if (!curComponent.value) return
        if (top !== undefined) curComponent.value.style.top = Math.round(top)
        if (left !== undefined) curComponent.value.style.left = Math.round(left)
        if (width) curComponent.value.style.width = Math.round(width)
        if (padding) curComponent.value.style.padding = Math.round(padding)
        if (height) curComponent.value.style.height = Math.round(height)
        if (rotate) curComponent.value.style.rotate = Math.round(rotate)
    }

    /**
     * 设置单个样式属性
     * @param {Object} params - 参数
     * @param {string} params.key - 样式属性名
     * @param {*} params.value - 样式属性值
     */
    const setShapeSingleStyle = ({ key, value }) => {
        if (!curComponent.value) return
        curComponent.value.style[key] = value
    }

    /**
     * 设置组件数据
     * @param {Array} data - 组件数据数组
     */
    const setComponentData = (data = []) => {
        componentData.value = data
    }

    /**
     * 添加组件
     * @param {Object} params - 参数
     * @param {*} params.component - 组件数据
     * @param {number} [params.index] - 插入位置索引
     */
    const addComponent = ({ component, index }) => {
        if (index !== undefined) {
            componentData.value.splice(index, 0, component)
        } else {
            componentData.value.push(component)
        }
    }

    /**
     * 删除组件
     * @param {number} [index] - 要删除的组件索引，默认为当前选中组件
     */
    const deleteComponent = (index) => {
        if (index === undefined) {
            index = curComponentIndex.value
        }

        if (index == curComponentIndex.value) {
            curComponentIndex.value = null
            curComponent.value = null
        }

        if (/\d/.test(index)) {
            componentData.value.splice(index, 1)
        }
    }

    // ==================== 历史记录方法 ====================

    /**
     * 撤销操作
     */
    const undo = async () => {
        if (useHistoryMode.value && historyManager.canUndo()) {
            await historyManager.undo()
            const currentComponent = componentData.value.find(c => c.id === curComponent.value?.id)
            if (curComponent.value && !currentComponent) {
                setCurComponent({ component: null, index: null })
            } else if (curComponent.value && currentComponent) {
                setCurComponent({ component: currentComponent, index: componentData.value.indexOf(currentComponent) })
            }
        } else if (snapshotIndex.value >= 0) {
            snapshotIndex.value--
            let data = deepCopy(snapshotData.value[snapshotIndex.value]) || JSON.parse(JSON.stringify(defaultcomponentData))
            if (curComponent.value) {
                const needClean = !data.find(component => curComponent.value.id === component.id)
                if (needClean) {
                    setCurComponent({ component: null, index: null })
                }
            }
            data = changeComponentsSizeWithScale(lastScale.value, data)
            setComponentData(data)
        }
    }

    /**
     * 重做操作
     */
    const redo = async () => {
        if (useHistoryMode.value && historyManager.canRedo()) {
            await historyManager.redo()
        } else if (snapshotIndex.value < snapshotData.value.length - 1) {
            snapshotIndex.value++
            const data = changeComponentsSizeWithScale(lastScale.value, deepCopy(snapshotData.value[snapshotIndex.value]))
            setComponentData(data)
        }
    }

    /**
     * 执行命令（用于历史记录）
     * @param {Object} command - 命令对象
     */
    const executeCommand = async (command) => {
        if (useHistoryMode.value) {
            await historyManager.executeCommand(command)
        } else {
            await command.execute()
            recordSnapshot()
        }
    }

    /**
     * 执行组合命令
     * @param {Array} commands - 命令数组
     */
    const executeComposite = (commands) => {
        const composite = new CompositeCommand({ commands })
        executeCommand(composite)
    }

    /**
     * 记录快照
     * @param {Object} [command] - 可选的命令对象
     */
    const recordSnapshot = (command) => {
        if (command && useHistoryMode.value) {
            executeCommand(command)
            return
        }
        let copyData = deepCopy(componentData.value)
        copyData.forEach(v => v.lastScale = lastScale.value)
        snapshotData.value[++snapshotIndex.value] = copyData
        if (snapshotIndex.value < snapshotData.value.length - 1) {
            snapshotData.value = snapshotData.value.slice(0, snapshotIndex.value + 1)
        }
    }

    // ==================== 组件操作方法（带ID/Index） ====================

    /**
     * 更新组件位置
     * @param {string} componentId - 组件ID
     * @param {Object} position - 位置对象 {top, left}
     */
    const updateComponentPosition = (componentId, position) => {
        const component = componentData.value.find(c => c.id === componentId)
        if (component) {
            if (position.top !== undefined) component.style.top = Math.round(position.top)
            if (position.left !== undefined) component.style.left = Math.round(position.left)
        }
    }

    /**
     * 更新组件样式
     * @param {string} componentId - 组件ID
     * @param {Object} style - 样式对象
     */
    const updateComponentStyle = (componentId, style) => {
        const component = componentData.value.find(c => c.id === componentId)
        if (component) {
            Object.keys(style).forEach(key => {
                if (style[key] !== undefined) {
                    component.style[key] = Math.round(style[key])
                }
            })
        }
    }

    /**
     * 根据ID获取组件
     * @param {string} componentId - 组件ID
     * @returns {*} 组件数据
     */
    const getComponentById = (componentId) => {
        return componentData.value.find(c => c.id === componentId)
    }

    /**
     * 根据ID获取组件索引
     * @param {string} componentId - 组件ID
     * @returns {number} 组件索引
     */
    const getComponentIndexById = (componentId) => {
        return componentData.value.findIndex(c => c.id === componentId)
    }

    /**
     * 根据ID删除组件
     * @param {string} componentId - 组件ID
     */
    const deleteComponentById = (componentId) => {
        const index = componentData.value.findIndex(c => c.id === componentId)
        if (index !== -1) {
            if (curComponent.value && curComponent.value.id === componentId) {
                curComponent.value = null
                curComponentIndex.value = null
            }
            componentData.value.splice(index, 1)
        }
    }

    /**
     * 根据索引删除组件
     * @param {number} index - 组件索引
     */
    const deleteComponentByIndex = (index) => {
        if (index >= 0 && index < componentData.value.length) {
            if (curComponentIndex.value === index) {
                curComponent.value = null
                curComponentIndex.value = null
            } else if (curComponentIndex.value > index) {
                curComponentIndex.value--
            }
            componentData.value.splice(index, 1)
        }
    }

    /**
     * 在指定索引位置添加组件
     * @param {Object} params - 参数
     * @param {*} params.component - 组件数据
     * @param {number} params.index - 插入位置
     */
    const addComponentAtIndex = ({ component, index }) => {
        if (index !== undefined && index >= 0) {
            componentData.value.splice(index, 0, component)
        } else {
            componentData.value.push(component)
        }
    }

    /**
     * 设置组件索引位置（移动组件）
     * @param {string} componentId - 组件ID
     * @param {number} newIndex - 新索引位置
     */
    const setComponentIndex = (componentId, newIndex) => {
        const currentIndex = componentData.value.findIndex(c => c.id === componentId)
        if (currentIndex !== -1 && newIndex >= 0 && newIndex < componentData.value.length) {
            const [component] = componentData.value.splice(currentIndex, 1)
            componentData.value.splice(newIndex, 0, component)
            if (curComponent.value && curComponent.value.id === componentId) {
                curComponentIndex.value = newIndex
            }
        }
    }

    // ==================== 动画方法 ====================

    /**
     * 添加动画
     * @param {*} animation - 动画数据
     */
    const addAnimation = (animation) => {
        curComponent.value.animations.push(animation)
    }

    /**
     * 移除动画
     * @param {number} index - 动画索引
     */
    const removeAnimation = (index) => {
        curComponent.value.animations.splice(index, 1)
    }

    /**
     * 修改动画
     * @param {Object} params - 参数
     * @param {number} params.index - 动画索引
     * @param {Object} params.data - 动画数据
     */
    const alterAnimation = ({ index, data = {} }) => {
        if (typeof index === 'number') {
            const original = curComponent.value.animations[index]
            curComponent.value.animations[index] = { ...original, ...data }
        }
    }

    // ==================== 编辑器/区域方法 ====================

    /**
     * 获取编辑器DOM元素
     */
    const getEditor = () => {
        editor.value = $('#editor')
    }

    /**
     * 设置区域选择数据
     * @param {*} data - 区域数据
     */
    const setAreaData = (data) => {
        areaData.value = data
    }

    // ==================== 组合/解组方法 ====================

    /**
     * 组合选中的组件
     * 将区域选择中的多个组件合并为一个组合组件
     */
    const compose = () => {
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

        addComponent({ component: groupComponent })

        eventBus.emit('hideArea')

        batchDeleteComponent(areaData.value.components)
        setCurComponent({
            component: componentData.value[componentData.value.length - 1],
            index: componentData.value.length - 1,
        })

        areaData.value.components = []
    }

    /**
     * 批量删除组件
     * @param {Array} deleteData - 要删除的组件数组
     */
    const batchDeleteComponent = (deleteData) => {
        deleteData.forEach(component => {
            for (let i = 0, len = componentData.value.length; i < len; i++) {
                if (component.id == componentData.value[i].id) {
                    componentData.value.splice(i, 1)
                    break
                }
            }
        })
    }

    /**
     * 解组当前组合组件
     */
    const decompose = () => {
        const parentStyle = { ...curComponent.value.style }
        const components = curComponent.value.propValue
        const editorRect = editor.value.getBoundingClientRect()

        deleteComponent()
        components.forEach(component => {
            decomposeComponent(component, editorRect, parentStyle)
            addComponent({ component })
        })
    }

    // ==================== 右键菜单方法 ====================

    /**
     * 显示右键菜单
     * @param {Object} params - 位置参数
     * @param {number} params.top - 顶部位置
     * @param {number} params.left - 左侧位置
     */
    const showContextMenu = ({ top, left }) => {
        menuShow.value = true
        menuTop.value = top
        menuLeft.value = left
    }

    /**
     * 隐藏右键菜单
     */
    const hideContextMenu = () => {
        menuShow.value = false
    }

    // ==================== 复制粘贴剪切方法 ====================

    /**
     * 复制当前组件
     */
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

    /**
     * 粘贴组件
     * @param {boolean} isMouse - 是否通过鼠标右键粘贴
     */
    const paste = (isMouse) => {
        if (!copyData.value) {
            toast('请选择组件')
            return
        }

        const data = copyData.value.data

        if (isMouse) {
            data.style.top = menuTop.value
            data.style.left = menuLeft.value
        } else {
            data.style.top += 10
            data.style.left += 10
        }

        addComponent({ component: deepCopyHelper(data) })
        if (isCut.value) {
            copyData.value = null
        }
    }

    /**
     * 剪切当前组件
     */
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

    /**
     * 恢复之前剪切的数据
     */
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

    /**
     * 深拷贝辅助函数（递归处理组合组件）
     * @param {*} data - 组件数据
     * @returns {*} 深拷贝后的组件数据
     */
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

    /**
     * 添加事件
     * @param {Object} params - 参数
     * @param {string} params.event - 事件名称
     * @param {*} params.param - 事件参数
     */
    const addEvent = ({ event, param }) => {
        curComponent.value.events[event] = param
    }

    /**
     * 移除事件
     * @param {string} event - 事件名称
     */
    const removeEvent = (event) => {
        delete curComponent.value.events[event]
    }

    // ==================== 层级调整方法 ====================

    /**
     * 上移一层
     */
    const upComponent = () => {
        if (curComponentIndex.value < componentData.value.length - 1) {
            swap(componentData.value, curComponentIndex.value, curComponentIndex.value + 1)
            curComponentIndex.value = curComponentIndex.value + 1
        } else {
            toast('已经到顶了')
        }
    }

    /**
     * 下移一层
     */
    const downComponent = () => {
        if (curComponentIndex.value > 0) {
            swap(componentData.value, curComponentIndex.value, curComponentIndex.value - 1)
            curComponentIndex.value = curComponentIndex.value - 1
        } else {
            toast('已经到底了')
        }
    }

    /**
     * 置顶
     */
    const topComponent = () => {
        if (curComponentIndex.value < componentData.value.length - 1) {
            componentData.value.splice(curComponentIndex.value, 1)
            componentData.value.push(curComponent.value)
            curComponentIndex.value = componentData.value.length - 1
        } else {
            toast('已经到顶了')
        }
    }

    /**
     * 置底
     */
    const bottomComponent = () => {
        if (curComponentIndex.value > 0) {
            componentData.value.splice(curComponentIndex.value, 1)
            componentData.value.unshift(curComponent.value)
            curComponentIndex.value = 0
        } else {
            toast('已经到底了')
        }
    }

    // ==================== 锁定方法 ====================

    /**
     * 锁定当前组件
     */
    const lock = () => {
        curComponent.value.isLock = true
    }

    /**
     * 解锁当前组件
     */
    const unlock = () => {
        curComponent.value.isLock = false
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
        snapshotData,
        snapshotIndex,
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

        // 历史记录方法
        undo,
        redo,
        recordSnapshot,
        executeCommand,
        executeComposite,

        // 组件操作方法（带ID/Index）
        updateComponentPosition,
        updateComponentStyle,
        getComponentById,
        getComponentIndexById,
        deleteComponentById,
        deleteComponentByIndex,
        addComponentAtIndex,
        setComponentIndex,

        // 历史记录管理器
        historyManager,
        useHistoryMode,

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
