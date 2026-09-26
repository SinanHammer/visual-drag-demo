import assert from 'node:assert/strict'
import {
    CANVAS_DOCUMENT_VERSION,
    migrateCanvasDocument,
    parseCanvasDocument,
    serializeCanvasDocument,
} from '../src/utils/canvasPersistence.js'
import { validateCanvasDocument } from '../src/schemas/component.schema.js'

const components = [{
    id: 'text-1',
    component: 'VText',
    label: '标题',
    style: { left: 10, top: 20, width: 160, height: 40 },
}]
const canvasStyle = { width: 1200, height: 740, background: '#fff' }

const serialized = serializeCanvasDocument({ components, canvasStyle })
const current = parseCanvasDocument(serialized)
assert.equal(current.version, CANVAS_DOCUMENT_VERSION)
assert.deepEqual(current.components, components)
assert.deepEqual(current.canvasStyle, canvasStyle)
assert.equal(validateCanvasDocument(current).valid, true)

const legacy = migrateCanvasDocument(components)
assert.equal(legacy.version, CANVAS_DOCUMENT_VERSION)
assert.equal(legacy.migratedFrom, 'legacy-component-array')
assert.deepEqual(legacy.components, components)

const oldObject = parseCanvasDocument(JSON.stringify({ version: 0, components, canvasStyle }))
assert.equal(oldObject.migratedFrom, 'legacy-object')
assert.throws(() => parseCanvasDocument(JSON.stringify({ version: 99, components })), /不支持的画布文档版本/)
assert.equal(validateCanvasDocument({ version: 1, components: [{ ...components[0], component: 'Unknown' }], canvasStyle }).valid, false)

console.log('PERSISTENCE_SMOKE_OK')
