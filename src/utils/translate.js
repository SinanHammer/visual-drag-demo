// @ts-nocheck
import { useMainStore } from '@/store'

/**
 * 角度转弧度转换函数
 * @param angle - 角度值
 * @returns 弧度值
 */
function angleToRadian(angle) {
    return angle * Math.PI / 180
}

export function sin(angle) {
    return Math.sin(angleToRadian(angle))
}

export function cos(angle) {
    return Math.cos(angleToRadian(angle))
}

/**
 * 计算根据圆心旋转后的点的坐标
 * 使用旋转矩阵公式计算绕中心点旋转后的新坐标
 * @param point - 旋转前的点坐标 {x, y}
 * @param center - 旋转中心点坐标 {x, y}
 * @param rotate - 旋转角度（度）
 * @returns 旋转后的坐标 {x, y}
 */
export function calculateRotatedPointCoordinate(point, center, rotate) {
    return {
        x: (point.x - center.x) * Math.cos(angleToRadian(rotate)) - (point.y - center.y) * Math.sin(angleToRadian(rotate)) + center.x,
        y: (point.x - center.x) * Math.sin(angleToRadian(rotate)) + (point.y - center.y) * Math.cos(angleToRadian(rotate)) + center.y,
    }
}

/**
 * 获取旋转后的点坐标（组件八个控制点之一：t顶部,b底部,l左侧,r右侧,lt左上,rt右上,lb左下,rb右下）
 * 根据点名称返回该点在旋转前的坐标位置
 * @param style - 组件样式 {left, top, width, height}
 * @param center - 组件中心点坐标
 * @param name - 点名称 ('t'|'b'|'l'|'r'|'lt'|'rt'|'lb'|'rb')
 * @returns 旋转前的点坐标
 */
export function getRotatedPointCoordinate(style, center, name) {
    let point
    switch (name) {
        case 't':
            point = {
                x: style.left + (style.width / 2),
                y: style.top,
            }
            break
        case 'b':
            point = {
                x: style.left + (style.width / 2),
                y: style.top + style.height,
            }
            break
        case 'l':
            point = {
                x: style.left,
                y: style.top + style.height / 2,
            }
            break
        case 'r':
            point = {
                x: style.left + style.width,
                y: style.top + style.height / 2,
            }
            break
        case 'lt':
            point = {
                x: style.left,
                y: style.top,
            }
            break
        case 'rt':
            point = {
                x: style.left + style.width,
                y: style.top,
            }
            break
        case 'lb':
            point = {
                x: style.left,
                y: style.top + style.height,
            }
            break
        default:
            point = {
                x: style.left + style.width,
                y: style.top + style.height,
            }
            break
    }

    return calculateRotatedPointCoordinate(point, center, style.rotate)
}

/**
 * 获取组件的中心点坐标
 * @param style - 组件样式 {left, top, width, height}
 * @returns 中心点坐标 {x, y}
 */
export function getCenterPoint(style) {
    return {
        x: style.left + style.width / 2,
        y: style.top + style.height / 2,
    }
}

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

/**
 * 将角度限制在 0-360 度范围内
 * @param angle - 角度值
 * @returns 限制后的角度值
 */
export function mod360(angle) {
    return (angle % 360 + 360) % 360
}

export async function changeStyleWithScale(value) {
    const store = await useMainStore()
    return value * parseInt(store.canvasStyleData.scale) / 100
}