<template>
    <v-chart 
        ref="chart" 
        class="chart" 
        :option="propValue.option"
        autoresize
    />
</template>

<script setup>
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { ScatterChart, BarChart, LineChart, PieChart } from 'echarts/charts'
import { useOnEvent } from '../common/useOnEvent'
import { TitleComponent, TooltipComponent, LegendComponent, GridComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([
    CanvasRenderer,
    ScatterChart,
    TitleComponent,
    TooltipComponent,
    LegendComponent,
    GridComponent,
    BarChart,
    LineChart,
    PieChart,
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

// 使用 OnEvent 组合式函数
useOnEvent(props)
</script>

<style scoped>
.chart {
    height: 400px;
}
</style>
