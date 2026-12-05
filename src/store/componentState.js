import { ref } from 'vue'

// 组件状态域：componentData 及选中态（无外部依赖）
export function useComponentState() {
    const componentData = ref([])

    const curComponent = ref(null)

    const curComponentIndex = ref(null)

    const isClickComponent = ref(false)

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

    return {
        componentData,
        curComponent,
        curComponentIndex,
        isClickComponent,
        setCurComponent,
        setShapeStyle,
        setShapeSingleStyle,
        setComponentData,
    }
}
