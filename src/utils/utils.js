/**
 * 深拷贝函数 - 递归拷贝对象或数组，返回完全独立的副本
 * @param target - 要拷贝的目标对象或数组
 * @returns 拷贝后的新对象或数组
 */
export function deepCopy(target) {
    if (target === null || typeof target !== 'object') {
        return target
    }

    const result = Array.isArray(target) ? [] : {}
    for (const key in target) {
        if (Object.prototype.hasOwnProperty.call(target, key)) {
            result[key] = deepCopy(target[key])
        }
    }

    return result
}

/**
 * 交换数组中两个位置的元素
 * @param arr - 要操作的数组
 * @param i - 第一个元素索引
 * @param j - 第二个元素索引
 */
export function swap(arr, i, j) {
    const temp = arr[i]
    arr[i] = arr[j]
    arr[j] = temp
}

/**
 * 封装 document.querySelector 选择器
 * @param selector - CSS 选择器字符串
 * @returns DOM 元素或 null
 */
export function $(selector) {
    return document.querySelector(selector)
}

/**
 * 判断组件是否需要阻止默认拖拽行为
 * 某些组件（如文本、矩形、圆形、SVG组件）允许拖拽放入
 * @param component - 组件名称
 * @returns 是否阻止拖拽
 */
const components = ['VText', 'RectShape', 'CircleShape']
export function isPreventDrop(component) {
    return !components.includes(component) && !component.startsWith('SVG')
}