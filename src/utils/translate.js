// @ts-nocheck
import { useMainStore } from '@/store'
export {
    sin,
    cos,
    calculateRotatedPointCoordinate,
    getRotatedPointCoordinate,
    getCenterPoint,
    mod360,
} from './geometry.js'

/**
 * 将数值转换为百分比字符串
 * @param value - 数值
 * @returns 百分比字符串，如 "50%"
 */
export function toPercent(value) {
    return `${value * 100}%`
}

/**
 * 限制数值在指定范围内
 * @param value - 要限制的数值
 * @param min - 最小值
 * @param max - 最大值
 * @returns 限制后的数值
 */
export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max)
}

export function changeStyleWithScale(value) {
    const store = useMainStore()
    return value * parseInt(store.canvasStyleData.scale) / 100
}
