import { $ } from './utils'
import { mod360 } from './translate'

/**
 * 分解组合组件 - 将分组内的子组件拆分出来
 * 计算拆分后各子组件的绝对位置和尺寸（相对于画布而非分组）
 * @param component - 要分解的组合组件
 * @param editorRect - 编辑器 DOM 元素的位置信息
 * @param parentStyle - 父分组的样式对象
 */
export default function decomposeComponent(component, editorRect, parentStyle) {
    const componentRect = $(`#component${component.id}`).getBoundingClientRect()
    // 获取元素的中心点坐标（相对于编辑器）
    const center = {
        x: componentRect.left - editorRect.left + componentRect.width / 2,
        y: componentRect.top - editorRect.top + componentRect.height / 2,
    }

    // 合并旋转角度（分组旋转 + 子组件自身旋转）
    component.style.rotate = mod360(component.style.rotate + parentStyle.rotate)
    // 将相对百分比尺寸转换为实际像素尺寸
    component.style.width = parseFloat(component.groupStyle.width) / 100 * parentStyle.width
    component.style.height = parseFloat(component.groupStyle.height) / 100 * parentStyle.height
    // 计算出元素新的 top left 坐标（基于中心点）
    component.style.left = center.x - component.style.width / 2
    component.style.top = center.y - component.style.height / 2
    // 清空分组样式（已拆分为独立组件）
    component.groupStyle = {}
}