/**
 * 组件等间距分布工具
 * 当选中 3+ 个组件时可执行水平或垂直等间距分布
 */

/**
 * 水平等间距分布
 * 将组件在水平方向上均匀分布（保持最左和最右组件位置不变）
 * @param {Array} components - 组件数组（需包含 style.left, style.width）
 * @returns {Array} 更新后的 { id, left } 数组
 */
export function distributeHorizontal(components) {
    if (!components || components.length < 3) return []

    const sorted = [...components].sort((a, b) => a.style.left - b.style.left)
    const first = sorted[0]
    const last = sorted[sorted.length - 1]

    // 计算首尾之间的总跨度
    const totalSpan = (last.style.left + last.style.width) - first.style.left
    // 所有组件的总宽度
    const totalComponentWidth = sorted.reduce((sum, c) => sum + c.style.width, 0)
    // 每个间隔的大小
    const gap = (totalSpan - totalComponentWidth) / (sorted.length - 1)

    const updates = []
    let currentX = first.style.left + first.style.width + gap

    for (let i = 1; i < sorted.length - 1; i++) {
        updates.push({
            id: sorted[i].id,
            left: Math.round(currentX),
        })
        currentX += sorted[i].style.width + gap
    }

    return updates
}

/**
 * 垂直等间距分布
 * 将组件在垂直方向上均匀分布（保持最上和最下组件位置不变）
 * @param {Array} components - 组件数组（需包含 style.top, style.height）
 * @returns {Array} 更新后的 { id, top } 数组
 */
export function distributeVertical(components) {
    if (!components || components.length < 3) return []

    const sorted = [...components].sort((a, b) => a.style.top - b.style.top)
    const first = sorted[0]
    const last = sorted[sorted.length - 1]

    const totalSpan = (last.style.top + last.style.height) - first.style.top
    const totalComponentHeight = sorted.reduce((sum, c) => sum + c.style.height, 0)
    const gap = (totalSpan - totalComponentHeight) / (sorted.length - 1)

    const updates = []
    let currentY = first.style.top + first.style.height + gap

    for (let i = 1; i < sorted.length - 1; i++) {
        updates.push({
            id: sorted[i].id,
            top: Math.round(currentY),
        })
        currentY += sorted[i].style.height + gap
    }

    return updates
}
