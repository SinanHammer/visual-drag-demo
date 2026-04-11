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

export function swap(arr, i, j) {
    const temp = arr[i]
    arr[i] = arr[j]
    arr[j] = temp
}

export function $(selector) {
    return document.querySelector(selector)
}

const components = ['VText', 'RectShape', 'CircleShape']
export function isPreventDrop(component) {
    return !components.includes(component) && !component.startsWith('SVG')
}
