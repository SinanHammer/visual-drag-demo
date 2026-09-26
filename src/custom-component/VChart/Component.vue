<template>
    <v-chart
        ref="chart"
        class="chart"
        :option="resolvedOption"
        autoresize
    />
</template>

<script setup>
import { computed, watch } from 'vue'
import * as echarts from 'echarts/core'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import {
    ScatterChart, BarChart, LineChart, PieChart, RadarChart, FunnelChart,
    GaugeChart, HeatmapChart, MapChart, SankeyChart, TreemapChart,
    SunburstChart, GraphChart, TreeChart, BoxplotChart,
} from 'echarts/charts'
import { useOnEvent } from '../common/useOnEvent'
import {
    TitleComponent, TooltipComponent, LegendComponent, GridComponent,
    VisualMapComponent, GeoComponent,
} from 'echarts/components'
import VChart from 'vue-echarts'
import { getChartTemplate } from './chartTemplates'

use([
    CanvasRenderer,
    TitleComponent,
    TooltipComponent,
    LegendComponent,
    GridComponent,
    VisualMapComponent,
    GeoComponent,
    ScatterChart,
    BarChart,
    LineChart,
    PieChart,
    RadarChart,
    FunnelChart,
    GaugeChart,
    HeatmapChart,
    MapChart,
    SankeyChart,
    TreemapChart,
    SunburstChart,
    GraphChart,
    TreeChart,
    BoxplotChart,
])

const props = defineProps({
    propValue: {
        type: Object,
        require: true,
        default: () => ({}),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

// 显式 option 优先；配置了 templateKey 时按模板库渲染（GIS-05/06）
const resolvedOption = computed(() => {
    if (props.propValue.templateKey) {
        return getChartTemplate(props.propValue.templateKey)
    }
    return props.propValue.option
})

// 地图模板依赖已注册的 GeoJSON，切换到 map 时按需加载（与 VMap 共用 china 地图数据）
watch(
    () => props.propValue.templateKey,
    async (type) => {
        if (type !== 'map') return
        try {
            const { loadChinaMap } = await import('@/utils/gis/chinaGeoJSON')
            const chinaJson = await loadChinaMap()
            echarts.registerMap('china', chinaJson)
        } catch (error) {
            console.warn('[VChart] china map load failed:', error)
        }
    },
    { immediate: true },
)

// 使用 OnEvent 组合式函数
useOnEvent(props)
</script>

<style scoped>
.chart {
    height: 400px;
}
</style>
