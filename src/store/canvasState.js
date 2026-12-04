import { ref } from 'vue'

// 画布/编辑器模式状态域：依赖 componentState 的 componentData、curComponent、isClickComponent
export function useCanvasState({ componentData, curComponent, isClickComponent }) {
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

    const rightList = ref(true)

    const isDarkMode = ref(false)

    const lastScale = ref(100)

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

    return {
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
    }
}
