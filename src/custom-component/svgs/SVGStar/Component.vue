<template>
    <div class="svg-star-container">
        <svg
            version="1.1"
            baseProfile="full"
            xmlns="http://www.w3.org/2000/svg"
        >
            <polygon
                ref="star"
                :points="points"
                :stroke="element.style.borderColor"
                :fill="element.style.backgroundColor"
                stroke-width="1"
            />
        </svg>
        <v-text :prop-value="element.propValue" :element="element" />
    </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useOnEvent } from '../../common/useOnEvent'

const props = defineProps({
    propValue: {
        type: String,
        required: true,
        default: '',
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

const points = ref('')

// 使用 OnEvent 组合式函数
useOnEvent(props)

watch(() => props.element.style.width, () => {
    draw()
})

watch(() => props.element.style.height, () => {
    draw()
})

onMounted(() => {
    draw()
})

const draw = () => {
    const { width, height } = props.element.style
    drawPolygon(width, height)
}

const drawPolygon = (width, height) => {
    // 五角星十个坐标点的比例集合
    const pointsArr = [
        [0.5, 0],
        [0.625, 0.375],
        [1, 0.375],
        [0.75, 0.625],
        [0.875, 1],
        [0.5, 0.75],
        [0.125, 1],
        [0.25, 0.625],
        [0, 0.375],
        [0.375, 0.375],
    ]

    const coordinatePoints = pointsArr.map(point => width * point[0] + ' ' + height * point[1])
    points.value = coordinatePoints.toString()
}
</script>

<style lang="scss" scoped>
.svg-star-container {
    width: 100%;
    height: 100%;

    svg {
        width: 100%;
        height: 100%;
    }

    .v-text {
        position: absolute;
        top: 58%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 50%;
        height: 40%;
    }
}
</style>
