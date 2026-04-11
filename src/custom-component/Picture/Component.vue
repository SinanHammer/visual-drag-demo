<template>
    <div style="overflow: hidden;">
        <canvas ref="canvas"></canvas>
    </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useOnEvent } from '../common/useOnEvent'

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

const canvas = ref(null)
const width = ref(0)
const height = ref(0)
const img = ref(null)
const ctx = ref(null)
const isFirst = ref(true)

// 使用 OnEvent 组合式函数
useOnEvent(props)

watch(() => props.element.style.width, () => {
    drawImage()
})

watch(() => props.element.style.height, () => {
    drawImage()
})

watch(() => props.propValue.flip.vertical, () => {
    mirrorFlip()
})

watch(() => props.propValue.flip.horizontal, () => {
    mirrorFlip()
})

onMounted(() => {
    ctx.value = canvas.value.getContext('2d')
    drawImage()
})

const drawImage = () => {
    const { width: w, height: h } = props.element.style
    canvas.value.width = w
    canvas.value.height = h
    if (isFirst.value) {
        isFirst.value = false
        img.value = document.createElement('img')
        img.value.src = props.propValue.url
        img.value.onload = () => {
            ctx.value.drawImage(img.value, 0, 0, w, h)
            mirrorFlip()
        }
    } else {
        mirrorFlip()
    }
}

const mirrorFlip = () => {
    const { vertical, horizontal } = props.propValue.flip
    const { width: w, height: h } = props.element.style
    const hvalue = horizontal ? -1 : 1
    const vValue = vertical ? -1 : 1

    // 清除图片
    ctx.value.clearRect(0, 0, w, h)
    // 平移图片
    ctx.value.translate(w / 2 - w * hvalue / 2, h / 2 - h * vValue / 2)
    // 对称镜像
    ctx.value.scale(hvalue, vValue)
    ctx.value.drawImage(img.value, 0, 0, w, h)
    // 还原坐标点
    ctx.value.setTransform(1, 0, 0, 1, 0, 0)
}
</script>
