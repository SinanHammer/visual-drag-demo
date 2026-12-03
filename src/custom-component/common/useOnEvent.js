import { onMounted, onBeforeUnmount, getCurrentInstance } from 'vue'
import eventBus from '@/utils/eventBus'

/**
 * 组件事件联动 Hook
 * 支持 v-click / v-hover 以及 GIS 事件 (gis:region-click / gis:point-click)
 * 通过组件的 linkage 配置定义联动关系
 */
export function useOnEvent(props) {
    const instance = getCurrentInstance()

    const element = props.element || {}
    const linkage = element.linkage || {}

    const changeStyle = (data = []) => {
        if (!element.style) return
        data.forEach(item => {
            item.style.forEach(e => {
                if (e.key) {
                    element.style[e.key] = e.value
                }
            })
        })
    }

    // 通用点击联动
    const onClick = (componentId) => {
        const data = linkage?.data?.filter(item => item.id === componentId && item.event === 'v-click') || []
        changeStyle(data)
    }

    // 通用 hover 联动
    const onHover = (componentId) => {
        const data = linkage?.data?.filter(item => item.id === componentId && item.event === 'v-hover') || []
        changeStyle(data)
    }

    // GIS 区域点击联动
    const onGisRegionClick = ({ componentId, regionName }) => {
        const data = linkage?.data?.filter(
            item => item.id === componentId && item.event === 'gis:region-click',
        ) || []
        if (data.length > 0) {
            changeStyle(data)
        }

        // 如果配置了数据过滤，通知该组件更新
        if (element.propValue?.filters !== undefined) {
            const filterConfig = linkage?.data?.find(
                item => item.id === componentId && item.event === 'gis:region-click',
            )
            if (filterConfig?.filterKey) {
                element.propValue.filters = {
                    ...element.propValue.filters,
                    [filterConfig.filterKey]: regionName,
                }
            }
        }
    }

    // GIS 点位点击联动
    const onGisPointClick = ({ componentId, lng, lat }) => {
        const data = linkage?.data?.filter(
            item => item.id === componentId && item.event === 'gis:point-click',
        ) || []
        if (data.length > 0) {
            changeStyle(data)
        }
    }

    // 注册事件监听
    if (linkage?.data?.length) {
        eventBus.on('v-click', onClick)
        eventBus.on('v-hover', onHover)
        eventBus.on('gis:region-click', onGisRegionClick)
        eventBus.on('gis:point-click', onGisPointClick)
    }

    onMounted(() => {
        const { data, duration } = linkage || {}
        if (data?.length && instance?.proxy?.$el) {
            instance.proxy.$el.style.transition = `all ${duration}s`
        }
    })

    onBeforeUnmount(() => {
        if (linkage?.data?.length) {
            eventBus.off('v-click', onClick)
            eventBus.off('v-hover', onHover)
            eventBus.off('gis:region-click', onGisRegionClick)
            eventBus.off('gis:point-click', onGisPointClick)
        }
    })
}
