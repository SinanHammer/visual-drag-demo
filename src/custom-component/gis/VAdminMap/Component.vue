<template>
    <div class="v-adminmap-container">
        <v-chart
            ref="chart"
            class="adminmap-chart"
            :option="adminmapOption"
            autoresize
            @click="handleMapClick"
        />
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { MapChart } from 'echarts/charts'
import {
    TitleComponent,
    TooltipComponent,
    VisualMapComponent,
    LegendComponent,
    GeoComponent,
} from 'echarts/components'
import VChart from 'vue-echarts'
import { useMainStore } from '@/store'
import { loadChinaMap, loadProvinceMap } from '@/utils/gis/chinaGeoJSON'
import { useOnEvent } from '@/custom-component/common/useOnEvent'
import eventBus from '@/utils/eventBus'

echarts.use([
    CanvasRenderer,
    MapChart,
    TitleComponent,
    TooltipComponent,
    VisualMapComponent,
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

const adminmapOption = computed(() => {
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
                if (params.value) {
                    return `${params.name}<br/>值: ${params.value}`
                }
                return params.name
            },
        },
        visualMap: {
            min: config.visualMin || 0,
            max: config.visualMax || 100,
            left: 'left',
            top: 'bottom',
            text: ['高', '低'],
            calculable: true,
            inRange: {
                color: config.colorRange || ['#e0f3db', '#a8ddb5', '#43a2ca', '#0868ac'],
            },
            textStyle: {
                color: '#fff',
            },
        },
        series: [{
            type: 'map',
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
                areaColor: config.areaColor || '#e0f3db',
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
            data: config.data?.map(item => ({
                name: item.name,
                value: item.value,
            })) || [],
            selectedMode: config.selectedMode !== false ? 'single' : false,
            select: {
                label: {
                    show: true,
                    color: '#fff',
                },
                itemStyle: {
                    areaColor: '#1a73e8',
                },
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

        if (props.propValue?.selectedRegion) {
            const provinceCode = getAdCode(props.propValue.selectedRegion)
            if (provinceCode) {
                const provinceJson = await loadProvinceMap(provinceCode)
                if (provinceJson) {
                    echarts.registerMap('province', provinceJson)
                }
            }
        }
    } catch (error) {
        console.error('行政区划地图加载失败:', error)
    }
})

function getAdCode(regionName) {
    const adCodes = {
        '北京': '110000', '天津': '120000', '河北': '130000', '山西': '140000',
        '内蒙古': '150000', '辽宁': '210000', '吉林': '220000', '黑龙江': '230000',
        '上海': '310000', '江苏': '320000', '浙江': '330000', '安徽': '340000',
        '福建': '350000', '江西': '360000', '山东': '370000', '河南': '410000',
        '湖北': '420000', '湖南': '430000', '广东': '440000', '广西': '450000',
        '海南': '460000', '重庆': '500000', '四川': '510000', '贵州': '520000',
        '云南': '530000', '西藏': '540000', '陕西': '610000', '甘肃': '620000',
        '青海': '630000', '宁夏': '640000', '新疆': '650000',
    }
    return adCodes[regionName]
}

const handleMapClick = async (params) => {
    if (params.componentType === 'series') {
        const config = props.propValue || {}
        if (config.level === 'province' && params.name) {
            const adCode = getAdCode(params.name)
            if (adCode) {
                try {
                    const geoJson = await loadProvinceMap(adCode)
                    if (geoJson) {
                        echarts.registerMap('province', geoJson)
                        // 通过 recordSnapshot 包裹变更，支持撤销/重做
                        store.recordSnapshot(draft => {
                            const comp = draft.find(c => c.id === props.element.id)
                            if (comp) {
                                comp.propValue.mapName = 'province'
                                comp.propValue.selectedRegion = params.name
                                comp.propValue.center = undefined
                            }
                        }, '下钻省份: ' + params.name)
                    }
                } catch (error) {
                    console.error('加载省份地图失败:', error)
                }
            }
        }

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
.v-adminmap-container {
  width: 100%;
  height: 100%;
}

.adminmap-chart {
  width: 100%;
  height: 100%;
}
</style>
