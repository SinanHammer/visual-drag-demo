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

let defaultcomponentData = []

export function setDefaultcomponentData(data = []) {
    defaultcomponentData = data
}

export const useMainStore = defineStore('main', () => {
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
    const componentData = ref([])
    const curComponent = ref(null)
    const curComponentIndex = ref(null)
    const isClickComponent = ref(false)
    const rightList = ref(true)
    const isDarkMode = ref(false)
    const lastScale = ref(100)

    const snapshotData = ref([])
    const snapshotIndex = ref(-1)

    const historyManager = new HistoryManager({ maxSize: 50 })
    const useHistoryMode = ref(true)

    const areaData = ref({
        style: { top: 0, left: 0, width: 0, height: 0 },
        components: [],
    })
    const editor = ref(null)

    const menuTop = ref(0)
    const menuLeft = ref(0)
    const menuShow = ref(false)

    const copyData = ref(null)
    const isCut = ref(false)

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

    const addComponent = ({ component, index }) => {
        if (index !== undefined) {
            componentData.value.splice(index, 0, component)
        } else {
            componentData.value.push(component)
        }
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
            componentData.value.splice(index, 1)
        }
    }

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

    const redo = async () => {
        if (useHistoryMode.value && historyManager.canRedo()) {
            await historyManager.redo()
        } else if (snapshotIndex.value < snapshotData.value.length - 1) {
            snapshotIndex.value++
            const data = changeComponentsSizeWithScale(lastScale.value, deepCopy(snapshotData.value[snapshotIndex.value]))
            setComponentData(data)
        }
    }

    const executeCommand = async (command) => {
        if (useHistoryMode.value) {
            await historyManager.executeCommand(command)
        } else {
            await command.execute()
            recordSnapshot()
        }
    }

    const executeComposite = (commands) => {
        const composite = new CompositeCommand({ commands })
        executeCommand(composite)
    }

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

    const updateComponentPosition = (componentId, position) => {
        const component = componentData.value.find(c => c.id === componentId)
        if (component) {
            if (position.top !== undefined) component.style.top = Math.round(position.top)
            if (position.left !== undefined) component.style.left = Math.round(position.left)
        }
    }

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

    const getComponentById = (componentId) => {
        return componentData.value.find(c => c.id === componentId)
    }

    const getComponentIndexById = (componentId) => {
        return componentData.value.findIndex(c => c.id === componentId)
    }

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

    const addComponentAtIndex = ({ component, index }) => {
        if (index !== undefined && index >= 0) {
            componentData.value.splice(index, 0, component)
        } else {
            componentData.value.push(component)
        }
    }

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

    const addAnimation = (animation) => {
        curComponent.value.animations.push(animation)
    }

    const removeAnimation = (index) => {
        curComponent.value.animations.splice(index, 1)
    }

    const alterAnimation = ({ index, data = {} }) => {
        if (typeof index === 'number') {
            const original = curComponent.value.animations[index]
            curComponent.value.animations[index] = { ...original, ...data }
        }
    }

    const getEditor = () => {
        editor.value = $('#editor')
    }

    const setAreaData = (data) => {
        areaData.value = data
    }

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

    const showContextMenu = ({ top, left }) => {
        menuShow.value = true
        menuTop.value = top
        menuLeft.value = left
    }

    const hideContextMenu = () => {
        menuShow.value = false
    }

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

    const addEvent = ({ event, param }) => {
        curComponent.value.events[event] = param
    }

    const removeEvent = (event) => {
        delete curComponent.value.events[event]
    }

    const upComponent = () => {
        if (curComponentIndex.value < componentData.value.length - 1) {
            swap(componentData.value, curComponentIndex.value, curComponentIndex.value + 1)
            curComponentIndex.value = curComponentIndex.value + 1
        } else {
            toast('已经到顶了')
        }
    }

    const downComponent = () => {
        if (curComponentIndex.value > 0) {
            swap(componentData.value, curComponentIndex.value, curComponentIndex.value - 1)
            curComponentIndex.value = curComponentIndex.value - 1
        } else {
            toast('已经到底了')
        }
    }

    const topComponent = () => {
        if (curComponentIndex.value < componentData.value.length - 1) {
            componentData.value.splice(curComponentIndex.value, 1)
            componentData.value.push(curComponent.value)
            curComponentIndex.value = componentData.value.length - 1
        } else {
            toast('已经到顶了')
        }
    }

    const bottomComponent = () => {
        if (curComponentIndex.value > 0) {
            componentData.value.splice(curComponentIndex.value, 1)
            componentData.value.unshift(curComponent.value)
            curComponentIndex.value = 0
        } else {
            toast('已经到底了')
        }
    }

    const lock = () => {
        curComponent.value.isLock = true
    }

    const unlock = () => {
        curComponent.value.isLock = false
    }

    return {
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
        aceSetCanvasData,
        setLastScale,
        aceSetcurComponent,
        setClickComponentStatus,
        isShowRightList,
        toggleDarkMode,
        setEditMode,
        setInEditorStatus,
        setCanvasStyle,
        setCurComponent,
        setShapeStyle,
        setShapeSingleStyle,
        setComponentData,
        addComponent,
        deleteComponent,
        undo,
        redo,
        recordSnapshot,
        executeCommand,
        executeComposite,
        updateComponentPosition,
        updateComponentStyle,
        getComponentById,
        getComponentIndexById,
        deleteComponentById,
        deleteComponentByIndex,
        addComponentAtIndex,
        setComponentIndex,
        historyManager,
        useHistoryMode,
        addAnimation,
        removeAnimation,
        alterAnimation,
        getEditor,
        setAreaData,
        compose,
        batchDeleteComponent,
        decompose,
        showContextMenu,
        hideContextMenu,
        copy,
        paste,
        cut,
        addEvent,
        removeEvent,
        upComponent,
        downComponent,
        topComponent,
        bottomComponent,
        lock,
        unlock,
    }
})
