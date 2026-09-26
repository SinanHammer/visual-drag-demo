/**
 * Versioned canvas document protocol.
 *
 * The editor historically stored componentData and canvasStyle separately and
 * exported a bare component array. This adapter accepts both legacy shapes and
 * produces one versioned document for new saves/exports.
 */

export const CANVAS_DOCUMENT_VERSION = 1

const clone = (value) => JSON.parse(JSON.stringify(value))

export function createCanvasDocument({ components = [], canvasStyle = {} } = {}) {
    if (!Array.isArray(components)) {
        throw new Error('画布组件数据必须是数组')
    }

    return {
        version: CANVAS_DOCUMENT_VERSION,
        components: clone(components),
        canvasStyle: clone(canvasStyle || {}),
    }
}

/**
 * Migrate an in-memory document or legacy bare component array to v1.
 * @param {unknown} input
 * @returns {{version: number, components: Array, canvasStyle: Object, migratedFrom?: string}}
 */
export function migrateCanvasDocument(input) {
    if (Array.isArray(input)) {
        return {
            ...createCanvasDocument({ components: input }),
            migratedFrom: 'legacy-component-array',
        }
    }

    if (!input || typeof input !== 'object') {
        throw new Error('画布文档必须是对象或组件数组')
    }

    if (input.version === CANVAS_DOCUMENT_VERSION) {
        return createCanvasDocument({
            components: input.components,
            canvasStyle: input.canvasStyle,
        })
    }

    // Reserved migration branch: future/old snapshots can explicitly declare
    // version 0 while keeping the same fields.
    if ((input.version === undefined || input.version === 0) && Array.isArray(input.components)) {
        return {
            ...createCanvasDocument({
                components: input.components,
                canvasStyle: input.canvasStyle,
            }),
            migratedFrom: 'legacy-object',
        }
    }

    throw new Error(`不支持的画布文档版本: ${input.version}`)
}

export function parseCanvasDocument(json) {
    let parsed
    try {
        parsed = JSON.parse(json)
    } catch (error) {
        throw new Error(`画布文档 JSON 解析失败: ${error.message}`)
    }

    return migrateCanvasDocument(parsed)
}

export function serializeCanvasDocument({ components = [], canvasStyle = {} } = {}) {
    return JSON.stringify(createCanvasDocument({ components, canvasStyle }), null, 4)
}

