<template>
    <div class="v-heatmap-container">
        <v-chart
            ref="chart"
            class="heatmap-chart"
            :option="heatmapOption"
            autoresize
            @click="handleMapClick"
        />
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { HeatmapChart } from 'echarts/charts'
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
import eventBus from '@/utils/eventBus'

echarts.use([
    CanvasRenderer,
    HeatmapChart,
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
const mapLoaded = ref(false)

useOnEvent(props)

const heatmapOption = computed(() => {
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
            position: 'top',
            formatter: (params) => {
                if (params.value) {
                    const [lng, lat, value] = params.value
                    return `经度: ${lng.toFixed(4)}<br/>纬度: ${lat.toFixed(4)}<br/>值: ${value}`
                }
                return params.name
            },
        },
        visualMap: {
            min: config.visualMin || 0,
            max: config.visualMax || 100,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: 0,
            inRange: {
                color: config.colorRange || ['#313695', '#4575b4', '#74add1', '#abd9e9', '#e0f3f8', '#ffffbf', '#fee090', '#fdae61', '#f46d43', '#d73027', '#a50026'],
            },
            textStyle: {
                color: '#fff',
            },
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
        series: [{
            type: 'heatmap',
            coordinateSystem: 'geo',
            data: config.data || [],
            pointSize: config.pointSize || 12,
            blurSize: config.blurSize || 18,
            label: {
                show: false,
            },
        }],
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
        console.error('热力图地图加载失败:', error)
    }
})

// GIS 点击事件发射
const handleMapClick = (params) => {
    if (params.value) {
        const [lng, lat, value] = params.value
        eventBus.emit('gis:point-click', {
            componentId: props.element.id,
            lng,
            lat,
            value,
            data: params.data,
        })
    }
}

// 时序动画：监听时间帧变化，切换热力数据
const onTimeChange = ({ timestamp }) => {
    const config = props.propValue || {}
    const frameData = config.timeSeriesData?.[timestamp]
    if (frameData && chart.value) {
        chart.value.setOption({
            series: [{ data: frameData }],
        })
    }
}

eventBus.on('gis:time-change', onTimeChange)

onBeforeUnmount(() => {
    eventBus.off('gis:time-change', onTimeChange)
})
</script>

<style scoped>
.v-heatmap-container {
  width: 100%;
  height: 100%;
}

.heatmap-chart {
  width: 100%;
  height: 100%;
}
</style>
