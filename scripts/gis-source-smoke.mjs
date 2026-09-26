/**
 * GIS 数据源 / 图层协议 smoke（GIS-06 验收）：
 * 合法配置通过、非法结构 fail-closed、图层 id 去重。
 */
import { validateDataSource, validateLayer, validateGisConfig, DATA_SOURCE_TYPES, LAYER_TYPES } from '../src/utils/gis/gisDataSource.js'

let passed = 0
let failed = 0

function ok(name, fn) {
    try {
        fn()
        passed += 1
        console.log(`  OK  ${name}`)
    } catch (error) {
        failed += 1
        console.error(`  FAIL ${name}: ${error.message}`)
    }
}

function rejects(fn) {
    try {
        fn()
        return false
    } catch {
        return true
    }
}

ok('数据源类型清单完整', () => {
    if (DATA_SOURCE_TYPES.join(',') !== 'static,api,websocket') throw new Error('类型清单不符')
    if (LAYER_TYPES.join(',') !== 'base,point,line,region,heatmap,flow') throw new Error('图层清单不符')
})

ok('static / api / websocket 合法数据源通过', () => {
    validateDataSource({ type: 'static', data: [] })
    validateDataSource({ type: 'api', url: 'https://example.com/api', interval: 5000 })
    validateDataSource({ type: 'websocket', url: 'wss://example.com/stream' })
})

ok('非法数据源 fail-closed', () => {
    if (!rejects(() => validateDataSource({ type: 'ftp' }))) throw new Error('未知类型未拒绝')
    if (!rejects(() => validateDataSource({ type: 'static' }))) throw new Error('缺 data 未拒绝')
    if (!rejects(() => validateDataSource({ type: 'api', url: 'ws://x' }))) throw new Error('api 配 ws url 未拒绝')
    if (!rejects(() => validateDataSource({ type: 'api', url: 'https://x', interval: 10 }))) throw new Error('间隔过小未拒绝')
    if (!rejects(() => validateDataSource({ type: 'websocket', url: 'https://x' }))) throw new Error('websocket 配 http url 未拒绝')
})

ok('合法图层 / GIS 配置通过', () => {
    validateLayer({ id: 'base-1', type: 'base' })
    validateGisConfig({
        baseLayer: { id: 'base-1', type: 'base' },
        overlayLayers: [
            { id: 'pt-1', type: 'point', source: { type: 'api', url: 'https://example.com/points', interval: 5000 } },
            { id: 'hm-1', type: 'heatmap', source: { type: 'static', data: [] } },
        ],
    })
})

ok('非法图层与重复 id fail-closed', () => {
    if (!rejects(() => validateLayer({ id: '', type: 'point' }))) throw new Error('空 id 未拒绝')
    if (!rejects(() => validateLayer({ id: 'x', type: 'cube' }))) throw new Error('未知图层类型未拒绝')
    if (!rejects(() => validateGisConfig({
        baseLayer: { id: 'b', type: 'base' },
        overlayLayers: [{ id: 'b', type: 'point', source: { type: 'static', data: [] } }],
    }))) throw new Error('重复 id 未拒绝')
})

console.log(`GIS_SOURCE_SMOKE_${failed === 0 ? 'OK' : 'FAILED'} passed=${passed} failed=${failed}`)
process.exit(failed === 0 ? 0 : 1)
