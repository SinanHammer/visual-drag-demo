import generateID from './generateID'

/**
 * 构建画布上下文信息，供 prompt 增强使用
 */
export const buildCanvasContext = (canvas, components) => {
    return {
        width: canvas.width,
        height: canvas.height,
        existingCount: components.length,
        availableSpace: calculateAvailableSpace(components, canvas),
        hasMapComponent: components.some(c =>
            ['VMap', 'VHeatmap', 'VFlowMap', 'VAdminMap'].includes(c.component),
        ),
    }
}

/**
 * 按面积法估算画布可用空间占比
 */
export const calculateAvailableSpace = (components, canvas) => {
    const usedArea = components.reduce((sum, comp) => {
        return sum + (comp.style?.width || 200) * (comp.style?.height || 150)
    }, 0)
    const totalArea = canvas.width * canvas.height
    const availablePercent = ((totalArea - usedArea) / totalArea * 100).toFixed(1)
    return `约 ${availablePercent}%`
}

/**
 * 将用户输入与画布约束合并为增强 prompt
 */
export const buildEnhancedPrompt = (userPrompt, canvasInfo) => {
    return `${userPrompt}

【画布约束信息】
- 画布尺寸: ${canvasInfo.width} x ${canvasInfo.height}px
- 已有组件数: ${canvasInfo.existingCount}
- 可用空间估算: ${canvasInfo.availableSpace}

【布局要求】
- 所有组件必须在画布范围内 (left >= 0, top >= 0, left+width <= ${canvasInfo.width}, top+height <= ${canvasInfo.height})
- 组件之间不要重叠（至少间隔 20px）
- 合理分配位置，保持视觉平衡
${canvasInfo.hasMapComponent ? '- 当前已有地图组件，新组件应避免与地图重叠' : ''}
- 如果涉及地理/地图相关需求，请使用 GIS 组件类型（VMap, VHeatmap, VFlowMap, VAdminMap）

请根据以上约束生成符合要求的组件配置。
`.trim()
}

/**
 * 规范化 AI 返回的组件数据；不修改传入对象，返回全新对象
 */
export const normalizeComponent = (component) => {
    const events = Array.isArray(component.events) || !component.events
        ? {}
        : component.events

    const normalized = {
        ...component,
        id: generateID(),
        animations: component.animations || [],
        events,
        groupStyle: component.groupStyle || {},
        isLock: component.isLock === undefined ? false : component.isLock,
        isHide: false,
        collapseName: component.collapseName || 'style',
        style: {
            rotate: 0,
            opacity: 1,
            ...component.style,
        },
    }

    if (!normalized.linkage || Object.keys(normalized.linkage).length === 0) {
        normalized.linkage = {
            duration: 0,
            data: [{
                id: '',
                label: '',
                event: '',
                style: [{ key: '', value: '' }],
            }],
        }
    }

    return normalized
}

/**
 * 带重试的 /api/generate 调用；onRetry(attempt) 在每次退避等待之前触发
 */
export const fetchGeneratedComponents = async (prompt, { maxRetries = 2, onRetry } = {}) => {
    let lastError = null

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            if (attempt > 0) {
                onRetry?.(attempt)
                // 指数退避等待
                await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt - 1)))
            }

            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt }),
            })

            if (!response.ok) {
                const errorText = await response.text()
                throw new Error(`请求失败 (${response.status}): ${errorText}`)
            }

            const result = await response.json()
            if (!result.success) {
                throw new Error(result.error || '生成失败')
            }

            if (!Array.isArray(result.data) || result.data.length === 0) {
                throw new Error('AI 返回数据为空或格式错误')
            }

            return result.data
        } catch (error) {
            lastError = error
            if (attempt < maxRetries) {
                console.warn(`AI 生成第 ${attempt + 1} 次失败，准备重试:`, error.message)
            }
        }
    }

    throw lastError
}
