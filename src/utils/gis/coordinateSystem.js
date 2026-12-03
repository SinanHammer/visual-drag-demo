/**
 * 坐标系工具类 - 提供地理坐标与屏幕坐标的转换
 * 支持 Mercator 投影、WGS84 → GCJ02 坐标偏转
 */
export class CoordinateSystem {
    constructor(options = {}) {
        this.projection = options.projection || 'mercator'
        this.center = options.center || [104.195397, 35.86166]
        this.zoom = options.zoom || 5
        this.mapSize = options.mapSize || { width: 800, height: 600 }
    }

    /**
   * 地理坐标 → 屏幕坐标
   */
    geoToScreen(lngLat) {
        const [lng, lat] = lngLat
        const x = (lng - this.center[0]) * Math.cos(this.center[1] * Math.PI / 180) * Math.pow(2, this.zoom) + this.mapSize.width / 2
        const y = (this.center[1] - lat) * Math.pow(2, this.zoom) + this.mapSize.height / 2
        return { x, y }
    }

    /**
   * 屏幕坐标 → 地理坐标
   */
    screenToGeo(screenPos) {
        const { x, y } = screenPos
        const lng = (x - this.mapSize.width / 2) / (Math.cos(this.center[1] * Math.PI / 180) * Math.pow(2, this.zoom)) + this.center[0]
        const lat = this.center[1] - (y - this.mapSize.height / 2) / Math.pow(2, this.zoom)
        return [lng, lat]
    }

    /**
   * WGS84 → GCJ02 (国测局坐标偏转)
   */
    wgs84ToGcj02(lng, lat) {
        if (this.isOutOfChina(lng, lat)) return [lng, lat]

        let dLat = this.transformLat(lng - 105.0, lat - 35.0)
        let dLng = this.transformLng(lng - 105.0, lat - 35.0)
        const radLat = lat / 180.0 * Math.PI
        let magic = Math.sin(radLat)
        const ee = 0.00669342162296594323
        const a = 6378245.0
        magic = 1 - ee * magic * magic
        const sqrtMagic = Math.sqrt(magic)
        dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI)
        dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI)
        return [lng + dLng, lat + dLat]
    }

    /**
   * 格式化坐标为可读字符串
   */
    formatCoordinate(lng, lat, precision = 4) {
        return `${lng.toFixed(precision)}°E, ${lat.toFixed(precision)}°N`
    }

    isOutOfChina(lng, lat) {
        return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271
    }

    transformLat(x, y) {
        let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.abs(x)
        ret += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0
        ret += (20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin(y / 3.0 * Math.PI)) * 2.0 / 3.0
        ret += (160.0 * Math.sin(y / 12.0 * Math.PI) + 320 * Math.sin(y * Math.PI / 30.0)) * 2.0 / 3.0
        return ret
    }

    transformLng(x, y) {
        let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.abs(x)
        ret += (20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0 / 3.0
        ret += (20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin(x / 3.0 * Math.PI)) * 2.0 / 3.0
        ret += (150.0 * Math.sin(x / 12.0 * Math.PI) + 300.0 * Math.sin(x / 30.0 * Math.PI)) * 2.0 / 3.0
        return ret
    }
}

export default CoordinateSystem
