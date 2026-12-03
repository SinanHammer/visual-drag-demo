import { describe, it, expect } from 'vitest'
import {
    CANVAS_DOCUMENT_VERSION,
    createCanvasDocument,
    migrateCanvasDocument,
    parseCanvasDocument,
    serializeCanvasDocument,
} from '../canvasPersistence'

describe('canvasPersistence', () => {
    describe('createCanvasDocument', () => {
        it('返回 version=1 的文档并深拷贝入参', () => {
            const components = [{ component: 'VText', style: { left: 0 } }]
            const canvasStyle = { width: 1200 }
            const doc = createCanvasDocument({ components, canvasStyle })
            expect(doc.version).toBe(CANVAS_DOCUMENT_VERSION)
            expect(doc.version).toBe(1)
            expect(doc.components).toEqual(components)
            expect(doc.canvasStyle).toEqual(canvasStyle)

            // 修改入参不影响文档（深拷贝）
            components.push({ component: 'VButton' })
            components[0].style.left = 999
            canvasStyle.width = 1920
            expect(doc.components).toHaveLength(1)
            expect(doc.components[0].style.left).toBe(0)
            expect(doc.canvasStyle.width).toBe(1200)
        })

        it('components 传非数组时 throw', () => {
            expect(() => createCanvasDocument({ components: 'nope' }))
            .toThrow('画布组件数据必须是数组')
        })
    })

    describe('migrateCanvasDocument', () => {
        it('裸数组输入迁移为 legacy-component-array', () => {
            const result = migrateCanvasDocument([{ component: 'VText', style: {} }])
            expect(result.version).toBe(1)
            expect(result.migratedFrom).toBe('legacy-component-array')
            expect(result.components).toHaveLength(1)
            expect(result.canvasStyle).toEqual({})
        })

        it('无 version 但含 components 的对象迁移为 legacy-object', () => {
            const result = migrateCanvasDocument({
                components: [{ component: 'VText', style: {} }],
                canvasStyle: { width: 1200 },
            })
            expect(result.version).toBe(1)
            expect(result.migratedFrom).toBe('legacy-object')
            expect(result.canvasStyle).toEqual({ width: 1200 })
        })

        it('version: 1 文档原样通过（无 migratedFrom）', () => {
            const doc = createCanvasDocument({ components: [], canvasStyle: {} })
            const result = migrateCanvasDocument(doc)
            expect(result.version).toBe(1)
            expect(result.migratedFrom).toBeUndefined()
        })

        it('version: 2 时 throw 不支持的画布文档版本', () => {
            expect(() => migrateCanvasDocument({ version: 2, components: [] }))
            .toThrow('不支持的画布文档版本')
        })

        it('非对象非数组输入时 throw', () => {
            expect(() => migrateCanvasDocument('string')).toThrow('画布文档必须是对象或组件数组')
            expect(() => migrateCanvasDocument(null)).toThrow('画布文档必须是对象或组件数组')
            expect(() => migrateCanvasDocument(42)).toThrow('画布文档必须是对象或组件数组')
        })
    })

    describe('parseCanvasDocument', () => {
        it('合法 legacy 数组 JSON 迁移成功', () => {
            const json = JSON.stringify([{ component: 'VText', style: {} }])
            const result = parseCanvasDocument(json)
            expect(result.version).toBe(1)
            expect(result.migratedFrom).toBe('legacy-component-array')
        })

        it('非法 JSON 时 throw 解析失败', () => {
            expect(() => parseCanvasDocument('{not json'))
            .toThrow('画布文档 JSON 解析失败')
        })
    })

    describe('serializeCanvasDocument', () => {
        it('序列化结果可解析回 version=1，缩进 4 空格', () => {
            const text = serializeCanvasDocument({
                components: [{ component: 'VText', style: {} }],
                canvasStyle: { width: 1200 },
            })
            expect(text).toContain('{\n    "version": 1,')
            expect(text).toContain('\n            "component"')
            const doc = JSON.parse(text)
            expect(doc.version).toBe(1)
            expect(doc.components).toHaveLength(1)
        })
    })
})
