import assert from 'node:assert/strict'
import { parseAndValidateComponents } from '../src/utils/aiComponentValidation.js'

const valid = JSON.stringify([{
    component: 'VText',
    label: '标题',
    style: { left: 0, top: 0, width: 200, height: 60, rotate: 0 },
}])
const parsed = parseAndValidateComponents(valid, { idFactory: (index) => `smoke-${index}` })
assert.equal(parsed[0].id, 'smoke-0')

assert.throws(() => parseAndValidateComponents(JSON.stringify([{
    component: 'Unknown',
    label: '非法组件',
    style: { left: 0, top: 0, width: 200, height: 60, rotate: 0 },
}]), { idFactory: () => 'invalid' }), /生成组件校验失败/)

assert.throws(() => parseAndValidateComponents(JSON.stringify([{
    component: 'VText',
    label: '越界组件',
    style: { left: 1100, top: 0, width: 200, height: 60, rotate: 0 },
}]), { idFactory: () => 'out-of-bounds' }), /生成组件语义校验失败/)

console.log('AI_VALIDATION_SMOKE_OK')
