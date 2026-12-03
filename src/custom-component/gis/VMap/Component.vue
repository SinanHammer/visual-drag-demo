<template>
    <div ref="mapContainer" class="v-map-container">
        <v-chart
            ref="chart"
            class="map-chart"
            :option="mapOption"
            autoresize
            @click="handleMapClick"
        />
    </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { MapChart } from 'echarts/charts'
import {
    TitleComponent,
    TooltipComponent,
    VisualMapComponent,
    GeoComponent,
} from 'echarts/components'
import VChart from 'vue-echarts'
import { useMainStore } from '@/store'
import { loadChinaMap } from '@/utils/gis/chinaGeoJSON'
import { useOnEvent } from '@/custom-component/common/useOnEvent'
import { CoordinateSystem } from '@/utils/gis/coordinateSystem'
import eventBus from '@/utils/eventBus'

echarts.use([
    CanvasRenderer,
    MapChart,
    TitleComponent,
    TooltipComponent,
    VisualMapComponent,
    GeoComponent,
])

const props = defineProps({
    propValue: {
        type: Object,
        required: true,
        default: () => ({}),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

const store = useMainStore()
const chart = ref(null)
const mapContainer = ref(null)
const mapLoaded = ref(false)

// 坐标系工具实例，用于 tooltip 坐标显示
const coordSystem = new CoordinateSystem({
    center: props.propValue?.center || [104.195397, 35.86166],
    zoom: props.propValue?.zoom || 1.2,
})

useOnEvent(props)

const mapOption = computed(() => {
    if (!mapLoaded.value) {
        return {}
    }
  
    const config = props.propValue || {}

    return {
        backgroundColor: config.backgroundColor || 'transparent',
        title: {
            text: config.title || '',
            left: 'center',
            textStyle: {
                color: '#fff',
                fontSize: 14,
            },
        },
        tooltip: {
            trigger: 'item',
            formatter: (params) => {
                if (params.seriesType === 'map') {
                    const coord = params.data?.coord
                    const coordStr = coord
                        ? `<br/>坐标: ${coordSystem.formatCoordinate(coord[0], coord[1])}`
                        : ''
                    return `${params.name}<br/>值: ${params.value || '-'}${coordStr}`
                }
                return params.name
            },
        },
        visualMap: config.showVisualMap ? {
            min: config.visualMin || 0,
            max: config.visualMax || 100,
            left: 'left',
            top: 'bottom',
            text: ['高', '低'],
            calculable: true,
            inRange: {
                color: config.colorRange || ['#50a3ba', '#eac736', '#d94e5d'],
            },
            textStyle: {
                color: '#fff',
            },
        } : undefined,
        geo: {
            map: config.mapName || 'china',
            roam: config.roam !== false,
            zoom: config.zoom || 1.2,
            center: config.center || [104.195397, 35.86166],
            label: {
                show: config.showLabel !== false,
                color: config.labelColor || '#fff',
                fontSize: config.labelFontSize || 10,
            },
            itemStyle: {
                areaColor: config.areaColor || '#194a77',
                borderColor: config.borderColor || '#4eaef7',
                borderWidth: config.borderWidth || 1,
            },
            emphasis: {
                label: {
                    show: true,
                    color: '#fff',
                },
                itemStyle: {
                    areaColor: '#2a91da',
                },
            },
            regions: config.regions || [],
        },
        series: config.data?.length ? [{
            type: 'map',
            map: config.mapName || 'china',
            geoIndex: 0,
            data: config.data.map(item => ({
                name: item.name,
                value: item.value,
            })),
        }] : [],
    }
})

onMounted(async () => {
    try {
        const chinaJson = await loadChinaMap()
        if (chinaJson) {
            echarts.registerMap('china', chinaJson)
            mapLoaded.value = true
        }
    } catch (error) {
        console.error('地图加载失败:', error)
    }
})

const handleMapClick = (params) => {
    if (params.componentType === 'geo') {
    // 发送 GIS 事件，供组件联动使用
        eventBus.emit('gis:region-click', {
            componentId: props.element.id,
            regionName: params.name,
            data: params.data,
        })
    }
}
</script>

<style scoped>
.v-map-container {
  width: 100%;
  height: 100%;
}

.map-chart {
  width: 100%;
  height: 100%;
}
</style>
