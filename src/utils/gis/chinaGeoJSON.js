const GEOJSON_CACHE = new Map()

export async function loadChinaMap() {
    const cacheKey = 'china'

    if (GEOJSON_CACHE.has(cacheKey)) {
        return GEOJSON_CACHE.get(cacheKey)
    }

    try {
        const response = await fetch(
            'https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json',
        )
    
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`)
        }

        const geoJson = await response.json()
        GEOJSON_CACHE.set(cacheKey, geoJson)
        return geoJson
    } catch (error) {
        console.error('加载中国地图数据失败:', error)
        throw error
    }
}

export async function loadProvinceMap(adCode) {
    const cacheKey = `province_${adCode}`

    if (GEOJSON_CACHE.has(cacheKey)) {
        return GEOJSON_CACHE.get(cacheKey)
    }

    try {
        const response = await fetch(
      `https://geo.datav.aliyun.com/areas_v3/bound/${adCode}_full.json`,
        )

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`)
        }

        const geoJson = await response.json()
        GEOJSON_CACHE.set(cacheKey, geoJson)
        return geoJson
    } catch (error) {
        console.error(`加载省份地图数据失败 (${adCode}):`, error)
        throw error
    }
}

export function clearCache() {
    GEOJSON_CACHE.clear()
}

export default { loadChinaMap, loadProvinceMap, clearCache }
