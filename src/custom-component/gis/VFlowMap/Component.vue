<template>
    <div class="v-flowmap-container">
        <v-chart
            ref="chart"
            class="flowmap-chart"
            :option="flowmapOption"
            autoresize
            @click="handleMapClick"
        />
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LinesChart, EffectScatterChart } from 'echarts/charts'
import {
    TitleComponent,
    TooltipComponent,
    LegendComponent,
    GeoComponent,
} from 'echarts/components'
import VChart from 'vue-echarts'
import { useMainStore } from '@/store'
import { loadChinaMap } from '@/utils/gis/chinaGeoJSON'
import { useOnEvent } from '@/custom-component/common/useOnEvent'
import eventBus from '@/utils/eventBus'

echarts.use([
    CanvasRenderer,
    LinesChart,
    EffectScatterChart,
    TitleComponent,
    TooltipComponent,
    LegendComponent,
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
const mapLoaded = ref(false)

useOnEvent(props)

const flowmapOption = computed(() => {
    if (!mapLoaded.value) {
        return {}
    }
  
    const config = props.propValue || {}

    const series = []

    if (config.points?.length) {
        series.push({
            name: '城市',
            type: 'effectScatter',
            coordinateSystem: 'geo',
            data: config.points.map(point => ({
                name: point.name,
                value: point.coords,
            })),
            symbolSize: config.symbolSize || 8,
            showEffectOn: 'render',
            rippleEffect: {
                brushType: 'stroke',
                scale: config.rippleScale || 4,
                period: config.animationDuration || 6,
            },
            label: {
                show: true,
                position: 'right',
                formatter: '{b}',
                color: '#fff',
                fontSize: 10,
            },
            itemStyle: {
                color: config.pointColor || '#fff',
            },
        })
    }

    if (config.lines?.length) {
        series.push({
            name: '迁徙路线',
            type: 'lines',
            coordinateSystem: 'geo',
            effect: {
                show: true,
                period: config.animationDuration || 6,
                trailLength: 0.3,
                symbol: 'arrow',
                symbolSize: config.symbolSize || 6,
                color: config.lineColor || '#fff',
            },
            lineStyle: {
                width: config.lineWidth || 1.5,
                opacity: config.lineOpacity || 0.6,
                curveness: config.curveness || 0.3,
                color: config.lineColor || '#fff',
            },
            data: config.lines.map(line => ({
                fromName: line.fromName,
                toName: line.toName,
                coords: line.coords,
                value: line.value || 0,
            })),
        })
    }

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
                if (params.seriesType === 'lines') {
                    return `${params.data.fromName} → ${params.data.toName}<br/>值: ${params.data.value}`
                }
                return params.name
            },
        },
        legend: {
            orient: 'vertical',
            top: 'bottom',
            left: 'left',
            textStyle: {
                color: '#fff',
            },
            data: ['城市', '迁徙路线'],
        },
        geo: {
            map: config.mapName || 'china',
            roam: config.roam !== false,
            zoom: config.zoom || 1.2,
            center: config.center || [104.195397, 35.86166],
            label: {
                show: false,
            },
            itemStyle: {
                areaColor: '#194a77',
                borderColor: '#4eaef7',
                borderWidth: 0.5,
            },
            emphasis: {
                itemStyle: {
                    areaColor: '#2a91da',
                },
            },
        },
        series,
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
        console.error('流向图地图加载失败:', error)
    }
})

// GIS 点击事件发射
const handleMapClick = (params) => {
    if (params.seriesType === 'effectScatter') {
        eventBus.emit('gis:point-click', {
            componentId: props.element.id,
            regionName: params.name,
            lng: params.value?.[0],
            lat: params.value?.[1],
            data: params.data,
        })
    } else if (params.seriesType === 'lines') {
        eventBus.emit('gis:region-click', {
            componentId: props.element.id,
            regionName: `${params.data.fromName} → ${params.data.toName}`,
            data: params.data,
        })
    }
}
</script>

<style scoped>
.v-flowmap-container {
  width: 100%;
  height: 100%;
}

.flowmap-chart {
  width: 100%;
  height: 100%;
}
</style>
