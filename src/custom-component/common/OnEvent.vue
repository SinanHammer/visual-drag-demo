<script setup>
import { onMounted, onBeforeUnmount, getCurrentInstance } from 'vue'
import eventBus from '@/utils/eventBus'

const props = defineProps({
    linkage: {
        type: Object,
        default: () => ({}),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

const instance = getCurrentInstance()

const changeStyle = (data = []) => {
    data.forEach(item => {
        item.style.forEach(e => {
            if (e.key) {
                props.element.style[e.key] = e.value
            }
        })
    })
}

const onClick = (componentId) => {
    const data = props.linkage?.data?.filter(item => item.id === componentId && item.event === 'v-click') || []
    changeStyle(data)
}

const onHover = (componentId) => {
    const data = props.linkage?.data?.filter(item => item.id === componentId && item.event === 'v-hover') || []
    changeStyle(data)
}

onMounted(() => {
    if (props.linkage?.data?.length) {
        eventBus.on('v-click', onClick)
        eventBus.on('v-hover', onHover)
    }
    const { data, duration } = props.linkage || {}
    if (data?.length) {
        instance.proxy.$el.style.transition = `all ${duration}s`
    }
})

onBeforeUnmount(() => {
    if (props.linkage?.data?.length) {
        eventBus.off('v-click', onClick)
        eventBus.off('v-hover', onHover)
    }
})
</script>
