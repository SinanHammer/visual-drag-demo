import { onMounted, onBeforeUnmount, getCurrentInstance } from 'vue'
import eventBus from '@/utils/eventBus'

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

    const onClick = (componentId) => {
        const data = linkage?.data?.filter(item => item.id === componentId && item.event === 'v-click') || []
        changeStyle(data)
    }

    const onHover = (componentId) => {
        const data = linkage?.data?.filter(item => item.id === componentId && item.event === 'v-hover') || []
        changeStyle(data)
    }

    if (linkage?.data?.length) {
        eventBus.on('v-click', onClick)
        eventBus.on('v-hover', onHover)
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
        }
    })
}
