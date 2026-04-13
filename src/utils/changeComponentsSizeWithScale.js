import { deepCopy } from '@/utils/utils'
import { useMainStore } from '@/store'
import { divide, multiply } from 'mathjs'

// 需要根据比例缩放的属性列表
const needToChangeAttrs = ['top', 'left', 'width', 'height', 'fontSize', 'padding']

/**
 * 根据比例缩放组件尺寸 - 批量更新所有组件的尺寸和位置
 * 用于画布缩放时同步调整组件大小
 * @param scale - 目标缩放比例
 * @param snapshotData - 可选的快照数据（用于预览模式）
 */
export default function changeComponentsSizeWithScale(scale, snapshotData = null) {
    const store = useMainStore()
    const componentData = snapshotData || deepCopy(store.componentData)
    componentData.forEach(component => {
        Object.keys(component.style).forEach(key => {
            if (needToChangeAttrs.includes(key)) {
                let newKey
                if (snapshotData) {
                    newKey = ((component.style[key] / snapshotData[0].lastScale) * scale).toFixed(4) - 0
                } else {
                    newKey = ((component.style[key] / store.canvasStyleData.scale) * scale).toFixed(4) - 0
                }

                if (key == 'top' || key == 'left') {
                    component.style[key] = newKey
                } else {
                    component.style[key] = newKey == 0 ? 1 : newKey
                }
            }
        })
    })

    if (snapshotData) {
        return componentData
    }

    store.setComponentData(componentData)
    store.setCurComponent({
        component: componentData[store.curComponentIndex],
        index: store.curComponentIndex,
    })

    store.setCanvasStyle({
        ...store.canvasStyleData,
        scale,
    })
}

// 单个组件需要缩放的属性列表
const needToChangeAttrs2 = ['width', 'height', 'fontSize', 'padding']

/**
 * 根据当前画布比例缩放单个组件的尺寸
 * @param component - 要缩放的组件对象
 */
export function changeComponentSizeWithScale(component) {
    const store = useMainStore()
    Object.keys(component.style).forEach(key => {
        if (needToChangeAttrs2.includes(key)) {
            const value = component.style[key]
            if (value === '' || value === null || value === undefined) return

            component.style[key] = format(value, store.canvasStyleData.scale)
        }
    })
}

/**
 * 格式化数值 - 根据缩放比例转换数值
 * @param value - 原始数值
 * @param scale - 当前缩放比例
 * @returns 缩放后的数值
 */
function format(value, scale) {
    return multiply(value, divide(parseFloat(scale), 100))
}