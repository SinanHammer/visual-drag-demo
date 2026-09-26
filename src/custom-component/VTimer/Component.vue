<template>
    <div class="v-timer">
        <span class="timer-date">{{ dateText }}</span>
        <span class="timer-time">{{ timeText }}</span>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useOnEvent } from '../common/useOnEvent'

const props = defineProps({
    propValue: {
        type: Object,
        default: () => ({ showDate: true, showSeconds: true }),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

useOnEvent(props)

const now = ref(new Date())
let timer = null

onMounted(() => {
    timer = setInterval(() => {
        now.value = new Date()
    }, 1000)
})

onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
})

const pad = (n) => String(n).padStart(2, '0')
const dateText = computed(() => {
    if (!props.propValue.showDate) return ''
    const d = now.value
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} 星期${'日一二三四五六'[d.getDay()]}`
})
const timeText = computed(() => {
    const t = now.value
    const base = `${pad(t.getHours())}:${pad(t.getMinutes())}`
    return props.propValue.showSeconds ? `${base}:${pad(t.getSeconds())}` : base
})
</script>

<style lang="scss" scoped>
.v-timer {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: #e8f3ff;
    background: rgba(8, 34, 63, 0.35);
    font-variant-numeric: tabular-nums;
}

.timer-time {
    font-size: 30px;
    font-weight: 600;
    letter-spacing: 2px;
}

.timer-date {
    font-size: 12px;
    opacity: 0.8;
}
</style>
