/**
 * GIS 数据源与图层协议（GIS-06）：统一描述大屏 GIS 组件的数据来源与图层叠加结构。
 *
 * 数据源三类：
 *  - static   静态配置数据（组件 propValue 内置）
 *  - api      周期拉取（method/url/interval，可选 headers）
 *  - websocket 长连接推送（url，onmessage 直接注入 series）
 *
 * 图层结构：baseLayer（底图）+ overlayLayers（按 zIndex 叠加的要素层）。
 * 校验函数 fail-closed：非法结构直接报错，供 Schema 与 AI 校验层复用。
 */

export const DATA_SOURCE_TYPES = ['static', 'api', 'websocket']

export const LAYER_TYPES = ['base', 'point', 'line', 'region', 'heatmap', 'flow']

function assert(condition, message) {
    if (!condition) throw new Error(`[gisDataSource] ${message}`)
}

export function validateDataSource(source) {
    assert(source && typeof source === 'object', '数据源必须是对象')
    assert(
        DATA_SOURCE_TYPES.includes(source.type),
        `数据源类型必须是 ${DATA_SOURCE_TYPES.join(' / ')}，收到：${source.type}`,
    )
    switch (source.type) {
        case 'static':
            assert(Array.isArray(source.data), 'static 数据源必须提供 data 数组')
            break
        case 'api':
            assert(typeof source.url === 'string' && source.url.startsWith('http'), 'api 数据源必须提供 http(s) url')
            assert(!source.interval || Number(source.interval) >= 1000, 'api 轮询间隔不得小于 1000ms')
            break
        case 'websocket':
            assert(
                typeof source.url === 'string' && (source.url.startsWith('ws://') || source.url.startsWith('wss://')),
                'websocket 数据源必须提供 ws(s):// url',
            )
            break
        default:
            break
    }
    return true
}

export function validateLayer(layer) {
    assert(layer && typeof layer === 'object', '图层必须是对象')
    assert(typeof layer.id === 'string' && layer.id, '图层必须有 id')
    assert(LAYER_TYPES.includes(layer.type), `图层类型必须是 ${LAYER_TYPES.join(' / ')}，收到：${layer.type}`)
    if (layer.type !== 'base') {
        validateDataSource(layer.source)
    }
    return true
}

export function validateGisConfig(config) {
    assert(config && typeof config === 'object', 'GIS 配置必须是对象')
    assert(validateLayer(config.baseLayer), 'baseLayer 校验失败')
    assert(config.baseLayer.type === 'base', 'baseLayer.type 必须是 base')
    const overlays = config.overlayLayers || []
    assert(Array.isArray(overlays), 'overlayLayers 必须是数组')
    const ids = new Set([config.baseLayer.id])
    for (const layer of overlays) {
        assert(validateLayer(layer), `overlay 图层 ${layer && layer.id} 校验失败`)
        assert(!ids.has(layer.id), `图层 id 重复：${layer.id}`)
        ids.add(layer.id)
    }
    return true
}
