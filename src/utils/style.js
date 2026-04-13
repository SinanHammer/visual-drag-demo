import { sin, cos, toPercent } from '@/utils/translate'

/**
 * 获取形状组件的样式 - 转换 width, height, top, left, rotate 为 CSS 样式对象
 * @param style - 组件样式对象
 * @returns 适用于 DOM 元素的样式对象
 */
export function getShapeStyle(style) {
    const result = {};
    ['width', 'height', 'top', 'left', 'rotate'].forEach(attr => {
        if (style[attr] === undefined || style[attr] === null) return
        if (attr != 'rotate') {
            result[attr] = style[attr] + 'px'
        } else {
            result.transform = 'rotate(' + style[attr] + 'deg)'
        }
    })

    return result
}

// 需要添加单位 (px) 的样式属性列表
const needUnit = [
    'fontSize',
    'width',
    'height',
    'top',
    'left',
    'borderWidth',
    'letterSpacing',
    'borderRadius',
]

/**
 * 获取 SVG 组件的样式 - 处理 SVG 特有属性并添加单位
 * @param style - SVG 组件样式对象
 * @param filter - 要过滤排除的属性列表
 * @returns 适用于 SVG 元素的样式对象
 */
export function getSVGStyle(style, filter = []) {
    const result = {};

    [
        'opacity',
        'width',
        'height',
        'top',
        'left',
        'rotate',
        'fontSize',
        'fontWeight',
        'lineHeight',
        'letterSpacing',
        'textAlign',
        'color',
    ].forEach(key => {
        if (!filter.includes(key)) {
            if (key != 'rotate') {
                if (style[key] !== '') {
                    result[key] = style[key]

                    if (needUnit.includes(key)) {
                        result[key] += 'px'
                    }
                }
            } else {
                result.transform = key + '(' + style[key] + 'deg)'
            }
        }
    })

    return result
}

/**
 * 获取普通组件的样式 - 处理一般组件属性并添加单位
 * @param style - 组件样式对象
 * @param filter - 要过滤排除的属性列表
 * @returns 适用于 DOM 元素的样式对象
 */
export function getStyle(style, filter = []) {
    const result = {}
    Object.keys(style).forEach(key => {
        if (!filter.includes(key)) {
            if (key != 'rotate') {
                if (style[key] !== '') {
                    result[key] = style[key]

                    if (needUnit.includes(key)) {
                        result[key] += 'px'
                    }
                }
            } else {
                result.transform = key + '(' + style[key] + 'deg)'
            }
        }
    })

    return result
}

/**
 * 获取组件旋转后的样式 - 计算旋转后新的位置和尺寸
 * 旋转后组件的范围会发生变化，需要重新计算 left, top, width, height
 * @param style - 原始样式对象
 * @returns 旋转后的样式对象（包含 bottom 和 right 属性）
 */
export function getComponentRotatedStyle(style) {
    style = { ...style }
    if (style.rotate != 0) {
        const newWidth = style.width * cos(style.rotate) + style.height * sin(style.rotate)
        const diffX = (style.width - newWidth) / 2
        style.left += diffX
        style.right = style.left + newWidth

        const newHeight = style.height * cos(style.rotate) + style.width * sin(style.rotate)
        const diffY = (newHeight - style.height) / 2
        style.top -= diffY
        style.bottom = style.top + newHeight

        style.width = newWidth
        style.height = newHeight
    } else {
        style.bottom = style.top + style.height
        style.right = style.left + style.width
    }

    return style
}

// 画布样式中需要过滤的属性（不直接用于 canvas 样式）
const filterKeys = ['width', 'height', 'scale']

/**
 * 获取画布样式 - 从画布样式数据中提取有效属性
 * @param canvasStyleData - 画布样式数据对象
 * @returns 适用于画布的样式对象
 */
export function getCanvasStyle(canvasStyleData) {
    const result = {}
    Object.keys(canvasStyleData).filter(key => !filterKeys.includes(key)).forEach(key => {
        result[key] = canvasStyleData[key]
        if (key === 'fontSize') {
            result[key] += 'px'
        }
    })

    return result
}

/**
 * 创建分组样式 - 计算分组内各子组件相对于父分组的百分比位置
 * 将子组件的 left, top, width, height 转换为相对于父分组宽高的百分比
 * @param groupComponent - 分组组件对象
 */
export function createGroupStyle(groupComponent) {
    const parentStyle = groupComponent.style
    groupComponent.propValue.forEach(component => {
        if (!Object.keys(component.groupStyle).length) {
            const style = { ...component.style }
            if (component.component.startsWith('SVG')) {
                component.groupStyle = getSVGStyle(style)
            } else {
                component.groupStyle = getStyle(style)
            }

            component.groupStyle.left = toPercent((style.left - parentStyle.left) / parentStyle.width)
            component.groupStyle.top = toPercent((style.top - parentStyle.top) / parentStyle.height)
            component.groupStyle.width = toPercent(style.width / parentStyle.width)
            component.groupStyle.height = toPercent(style.height / parentStyle.height)
        }
    })
}