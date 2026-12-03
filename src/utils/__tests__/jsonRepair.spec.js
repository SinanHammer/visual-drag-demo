import { describe, it, expect } from 'vitest'
import {
    extractAndRepairJSON,
    validateComponentArray,
    repairCommonErrors,
    safeJSONParse,
    intelligentJSONExtract,
} from '../jsonRepair'

describe('JSON Repair Utilities', () => {
    describe('extractAndRepairJSON', () => {
        it('should parse valid JSON', () => {
            const json = '[{"id": 1, "name": "Test"}]'
            const result = extractAndRepairJSON(json)
            expect(result).toEqual([{ id: 1, name: 'Test' }])
        })

        it('should repair trailing commas in arrays', () => {
            const json = '[{"id": 1,}, ]'
            const result = extractAndRepairJSON(json)
            expect(Array.isArray(result)).toBe(true)
        })

        it('should repair trailing commas in objects', () => {
            const json = '{"id": 1, "name": "Test",}'
            const result = extractAndRepairJSON(json)
            expect(result).toHaveProperty('id')
        })

        it('should throw for completely invalid JSON', () => {
            const json = 'not json at all'
            expect(() => extractAndRepairJSON(json)).toThrow()
        })

        it('should extract array from mixed content', () => {
            const content = 'Some text before [{"id": 1}] and after'
            const result = extractAndRepairJSON(content)
            expect(Array.isArray(result)).toBe(true)
            expect(result[0].id).toBe(1)
        })
    })

    describe('validateComponentArray', () => {
        it('should pass for valid component array', () => {
            const data = [
                { component: 'VChart', label: 'Chart 1', style: {} },
                { component: 'VText', label: 'Title', style: {} },
            ]
            const result = validateComponentArray(data)
            expect(result).toEqual(data)
        })

        it('should fail for non-array input', () => {
            const data = { component: 'VChart' }
            expect(() => validateComponentArray(data)).toThrow('array of components')
        })

        it('should fail for empty array', () => {
            const data = []
            expect(() => validateComponentArray(data)).toThrow('empty')
        })

        it('should fail for invalid component object', () => {
            const data = [null, { component: 'VChart' }]
            expect(() => validateComponentArray(data)).toThrow()
        })
    })

    describe('repairCommonErrors', () => {
        it('should fix single quotes to double quotes', () => {
            const json = '{\'name\': \'test\'}'
            const repaired = repairCommonErrors(json)
            expect(repaired).not.toContain('\'')
        })

        it('should fix unquoted property names', () => {
            const json = '{name: "test", age: 30}'
            const repaired = repairCommonErrors(json)
            expect(repaired).toContain('"name"')
            expect(repaired).toContain('"age"')
        })

        it('should remove trailing commas', () => {
            const json = '{"a": 1, "b": 2,}'
            const repaired = repairCommonErrors(json)
            expect(repaired).not.toContain('2,}')
        })
    })

    describe('safeJSONParse', () => {
        it('should parse valid JSON successfully', () => {
            const json = '{"id": 1, "name": "test"}'
            const result = safeJSONParse(json)
            expect(result.success).toBe(true)
            expect(result.data.id).toBe(1)
        })

        it('should return error info for invalid JSON', () => {
            const json = '{invalid json}'
            const result = safeJSONParse(json)
            expect(result.success).toBe(false)
            expect(result.error).toBeDefined()
            expect(result.snippet).toBeDefined()
        })

        it('should provide position info on parse error', () => {
            const json = '{"key": "value"'
            const result = safeJSONParse(json)
            expect(result.success).toBe(false)
            expect(result.error).toBeDefined()
            expect(typeof result.position).toBe('number')
            expect(result.snippet).toContain('value')
        })
    })

    describe('intelligentJSONExtract', () => {
        it('should extract JSON array from mixed content', () => {
            const content = 'Here is the config: [{"id": 1, "name": "Test"}] end'
            const result = intelligentJSONExtract(content)
            expect(Array.isArray(result)).toBe(true)
            expect(result[0].id).toBe(1)
        })

        it('should extract JSON object from mixed content', () => {
            const content = 'Config: {"status": "ok", "data": []} end'
            const result = intelligentJSONExtract(content)
            expect(result.status).toBe('ok')
        })

        it('should attempt repairs on extraction', () => {
            const content = 'Config: {"status": "ok",} end'
            const result = intelligentJSONExtract(content)
            expect(result.status).toBe('ok')
        })

        it('should throw when no JSON found', () => {
            const content = 'This is just plain text with no JSON'
            expect(() => intelligentJSONExtract(content)).toThrow('No valid JSON found')
        })

        it('should handle complex nested structures', () => {
            const content = `Here's the data: [
                {
                    "component": "VChart",
                    "propValue": {
                        "data": [1, 2, 3],
                        "type": "bar"
                    }
                }
            ]`
            const result = intelligentJSONExtract(content)
            expect(Array.isArray(result)).toBe(true)
            expect(result[0].component).toBe('VChart')
            expect(result[0].propValue.data).toEqual([1, 2, 3])
        })
    })

    describe('Integration scenarios', () => {
        it('should handle AI response with natural language prefix', () => {
            const aiResponse = `
            Here are the generated components for your dashboard:

            [
                {
                    "component": "VMap",
                    "label": "China Map",
                    "style": {"left": 0, "top": 0, "width": 600, "height": 400},
                    "propValue": {"mapName": "china", "zoom": 1}
                },
                {
                    "component": "VChart",
                    "label": "Sales Chart",
                    "style": {"left": 610, "top": 0, "width": 590, "height": 400},
                    "propValue": {"type": "bar"}
                }
            ]

            I've created 2 components for you.
            `
            const result = intelligentJSONExtract(aiResponse)
            expect(Array.isArray(result)).toBe(true)
            expect(result).toHaveLength(2)
        })

        it('should handle response with minor syntax errors', () => {
            const response = `Generated components:
            [
                {
                    "component": "VText",
                    "label": "Title",
                    "style": {"left": 0, "top": 0, "width": 200, "height": 50},
                },
                {
                    "component": "VButton",
                    "label": "Submit",
                    "style": {"left": 0, "top": 60, "width": 100, "height": 40}
                },
            ]`
            const result = intelligentJSONExtract(response)
            expect(Array.isArray(result)).toBe(true)
            expect(result).toHaveLength(2)
        })
    })
})
