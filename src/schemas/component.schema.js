/**
 * 组件与画布数据运行时校验模块
 * 提供 validateComponent / validateCanvas / validateAndClamp 等函数
 * 用于保存、加载、AI 生成插入时的数据完整性保障
 */

// 有效的组件类型列表
const VALID_COMPONENT_TYPES = [
    'VText',
    'VButton',
    'Picture',
    'RectShape',
    'CircleShape',
    'LineShape',
    'SVGStar',
    'SVGTriangle',
    'VTable',
    'VChart',
    'Group',
    'VMap',
    'VHeatmap',
    'VFlowMap',
    'VAdminMap',
    'VTimeline',
    'VScrollTable',
    'VTimer',
    'VCarousel',
    'VIFrame',
    'VVideo',
]

/**
 * 校验单个组件的数据完整性
 * @param {Object} component - 组件数据对象
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
export function validateComponent(component) {
    const errors = []
    const warnings = []

    if (!component || typeof component !== 'object') {
        return { valid: false, errors: ['组件数据必须是对象'], warnings }
    }

    // 必填字段校验
    if (!component.id || typeof component.id !== 'string') {
        errors.push('缺少有效的组件 id')
    }

    if (!component.component || typeof component.component !== 'string') {
        errors.push('缺少组件类型 (component)')
    } else if (!VALID_COMPONENT_TYPES.includes(component.component)) {
        errors.push(`未知组件类型: ${component.component}`)
    }

    if (!component.label || typeof component.label !== 'string') {
        warnings.push('缺少组件标签 (label)')
    }

    // style 校验
    if (!component.style || typeof component.style !== 'object') {
        errors.push('缺少 style 对象')
    } else {
        const { style } = component
        if (typeof style.width !== 'number' || style.width <= 0) {
            errors.push('style.width 必须为正数')
        }
        if (typeof style.height !== 'number' || style.height <= 0) {
            errors.push('style.height 必须为正数')
        }
        if (style.left !== undefined && typeof style.left !== 'number') {
            errors.push('style.left 必须为数字')
        }
        if (style.top !== undefined && typeof style.top !== 'number') {
            errors.push('style.top 必须为数字')
        }
        if (style.rotate !== undefined && (typeof style.rotate !== 'number' || style.rotate < 0 || style.rotate > 360)) {
            errors.push('style.rotate 必须在 0-360 之间')
        }
        if (style.opacity !== undefined && (typeof style.opacity !== 'number' || style.opacity < 0 || style.opacity > 1)) {
            warnings.push('style.opacity 应在 0-1 之间')
        }
    }

    // 可选字段默认值校验
    if (component.animations !== undefined && !Array.isArray(component.animations)) {
        errors.push('animations 必须为数组')
    }

    if (component.events !== undefined && (typeof component.events !== 'object' || Array.isArray(component.events))) {
        errors.push('events 必须为对象')
    }

    if (component.isLock !== undefined && typeof component.isLock !== 'boolean') {
        warnings.push('isLock 应为布尔值')
    }

    return { valid: errors.length === 0, errors, warnings }
}

/**
 * 校验画布数据完整性
 * @param {Object} canvasData - 画布配置数据
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
export function validateCanvas(canvasData) {
    const errors = []
    const warnings = []

    if (!canvasData || typeof canvasData !== 'object') {
        return { valid: false, errors: ['画布数据必须是对象'], warnings }
    }

    // 画布尺寸校验
    if (typeof canvasData.width !== 'number' || canvasData.width < 100 || canvasData.width > 10000) {
        errors.push('画布宽度必须在 100-10000 之间')
    }

    if (typeof canvasData.height !== 'number' || canvasData.height < 100 || canvasData.height > 10000) {
        errors.push('画布高度必须在 100-10000 之间')
    }

    if (canvasData.scale !== undefined && (typeof canvasData.scale !== 'number' || canvasData.scale < 10 || canvasData.scale > 500)) {
        warnings.push('画布缩放比例异常，应在 10-500 之间')
    }

    return { valid: errors.length === 0, errors, warnings }
}

/**
 * 校验组件数组（完整画布内容）
 * @param {Array} components - 组件数据数组
 * @param {Object} canvasStyle - 画布样式（用于边界检查）
 * @returns {{ valid: boolean, errors: string[], warnings: string[], invalidIndices: number[] }}
 */
export function validateComponentData(components, canvasStyle = null) {
    const errors = []
    const warnings = []
    const invalidIndices = []

    if (!Array.isArray(components)) {
        return { valid: false, errors: ['componentData 必须为数组'], warnings, invalidIndices }
    }

    // 检查 ID 唯一性
    const ids = new Set()
    components.forEach((comp, index) => {
        const result = validateComponent(comp)
        if (!result.valid) {
            invalidIndices.push(index)
            result.errors.forEach(e => errors.push(`组件[${index}] ${comp.label || ''}: ${e}`))
        }
        result.warnings.forEach(w => warnings.push(`组件[${index}] ${comp.label || ''}: ${w}`))

        if (comp.id) {
            if (ids.has(comp.id)) {
                errors.push(`组件[${index}]: ID 重复 (${comp.id})`)
            }
            ids.add(comp.id)
        }

        // 边界检查
        if (canvasStyle && comp.style) {
            if (comp.style.left < 0) {
                warnings.push(`组件[${index}] ${comp.label || ''}: left 为负值`)
            }
            if (comp.style.top < 0) {
                warnings.push(`组件[${index}] ${comp.label || ''}: top 为负值`)
            }
            if (comp.style.left + comp.style.width > canvasStyle.width) {
                warnings.push(`组件[${index}] ${comp.label || ''}: 超出画布右边界`)
            }
            if (comp.style.top + comp.style.height > canvasStyle.height) {
                warnings.push(`组件[${index}] ${comp.label || ''}: 超出画布下边界`)
            }
        }
    })

    return { valid: errors.length === 0, errors, warnings, invalidIndices }
}

/**
 * Validate the versioned canvas document shared by canvas, persistence and AI
 * import/export paths.
 */
export function validateCanvasDocument(document, expectedVersion = 1) {
    const errors = []
    const warnings = []
    const invalidIndices = []

    if (!document || typeof document !== 'object' || Array.isArray(document)) {
        return { valid: false, errors: ['画布文档必须是对象'], warnings, invalidIndices }
    }
    if (document.version !== expectedVersion) {
        errors.push(`画布文档版本必须为 ${expectedVersion}`)
    }
    if (!Array.isArray(document.components)) {
        errors.push('画布文档 components 必须为数组')
    } else {
        const componentResult = validateComponentData(document.components, document.canvasStyle || null)
        errors.push(...componentResult.errors)
        warnings.push(...componentResult.warnings)
        invalidIndices.push(...componentResult.invalidIndices)
    }
    if (document.canvasStyle !== undefined && document.canvasStyle !== null) {
        const canvasResult = validateCanvas(document.canvasStyle)
        errors.push(...canvasResult.errors)
        warnings.push(...canvasResult.warnings)
    }

    return { valid: errors.length === 0, errors, warnings, invalidIndices }
}

/**
 * 校验并修正组件数据（用于 AI 生成后的 clamp）
 * 将组件位置和尺寸限制在画布范围内
 * @param {Object} component - 组件数据
 * @param {Object} canvasStyle - 画布样式 { width, height }
 * @returns {Object} 修正后的组件数据（浅拷贝）
 */
export function validateAndClamp(component, canvasStyle) {
    const clamped = { ...component, style: { ...component.style } }

    // 确保尺寸不超出画布
    clamped.style.width = Math.min(
        Math.max(clamped.style.width || 100, 20),
        canvasStyle.width,
    )
    clamped.style.height = Math.min(
        Math.max(clamped.style.height || 100, 20),
        canvasStyle.height,
    )

    // 确保位置在画布范围内
    clamped.style.left = Math.max(
        0,
        Math.min(clamped.style.left || 0, canvasStyle.width - clamped.style.width),
    )
    clamped.style.top = Math.max(
        0,
        Math.min(clamped.style.top || 0, canvasStyle.height - clamped.style.height),
    )

    // 确保 rotate 在有效范围
    if (clamped.style.rotate !== undefined) {
        clamped.style.rotate = Math.max(0, Math.min(360, clamped.style.rotate || 0))
    }

    // 确保 opacity 在有效范围
    if (clamped.style.opacity !== undefined) {
        clamped.style.opacity = Math.max(0, Math.min(1, clamped.style.opacity ?? 1))
    }

    return clamped
}

/**
 * 安全解析并校验 JSON 数据（用于 localStorage 加载）
 * @param {string} jsonStr - JSON 字符串
 * @param {Object} defaults - 解析失败时的默认值
 * @returns {{ data: any, valid: boolean, errors: string[] }}
 */
export function safeParse(jsonStr, defaults = null) {
    try {
        const data = JSON.parse(jsonStr)
        return { data, valid: true, errors: [] }
    } catch (e) {
        return { data: defaults, valid: false, errors: [`JSON 解析失败: ${e.message}`] }
    }
}
