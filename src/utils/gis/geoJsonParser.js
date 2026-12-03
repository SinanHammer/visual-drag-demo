export class GeoJsonParser {
    static parse(geoJson) {
        if (!geoJson || geoJson.type !== 'FeatureCollection') {
            throw new Error('Invalid GeoJSON format')
        }

        return {
            type: 'FeatureCollection',
            features: geoJson.features.map(feature => ({
                ...feature,
                properties: feature.properties || {},
            })),
        }
    }

    static extractCoordinates(geoJson) {
        const coordinates = []

        const extractFromGeometry = (geometry) => {
            if (!geometry) return

            switch (geometry.type) {
                case 'Point':
                    coordinates.push(geometry.coordinates)
                    break
                case 'MultiPoint':
                    coordinates.push(...geometry.coordinates)
                    break
                case 'LineString':
                    coordinates.push(...geometry.coordinates)
                    break
                case 'Polygon':
                case 'MultiPolygon':
                    geometry.coordinates.forEach(ring => {
                        coordinates.push(...ring)
                    })
                    break
            }
        }

        geoJson.features?.forEach(feature => {
            extractFromGeometry(feature.geometry)
        })

        return coordinates
    }

    static getBounds(geoJson) {
        const coords = this.extractCoordinates(geoJson)

        return {
            minLng: Math.min(...coords.map(c => c[0])),
            maxLng: Math.max(...coords.map(c => c[0])),
            minLat: Math.min(...coords.map(c => c[1])),
            maxLat: Math.max(...coords.map(c => c[1])),
        }
    }

    static getCenter(geoJson) {
        const bounds = this.getBounds(geoJson)
        return [
            (bounds.minLng + bounds.maxLng) / 2,
            (bounds.minLat + bounds.maxLat) / 2,
        ]
    }

    static toEChartsSeriesData(geoJson, valueField = 'value') {
        if (!geoJson?.features) return []

        return geoJson.features.map(feature => ({
            name: feature.properties?.name || '',
            value: feature.properties?.[valueField] || 0,
            ...feature.properties,
        }))
    }
}

export default GeoJsonParser
