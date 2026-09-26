<template>
    <div class="v-carousel">
        <img
            v-if="currentImage"
            :src="currentImage"
            class="carousel-img"
            alt="carousel"
        />
        <div v-else class="carousel-empty">配置图片地址列表</div>
        <div class="carousel-dots">
            <span
                v-for="(img, i) in images"
                :key="i"
                class="dot"
                :class="{ active: i === index }"
            ></span>
        </div>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useOnEvent } from '../common/useOnEvent'

const props = defineProps({
    propValue: {
        type: Object,
        default: () => ({ images: [], interval: 3000 }),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

useOnEvent(props)

const images = computed(() => props.propValue.images || [])
const index = ref(0)
let timer = null

const currentImage = computed(() => images.value[index.value])

onMounted(() => {
    const interval = Math.max(1000, Number(props.propValue.interval) || 3000)
    timer = setInterval(() => {
        if (images.value.length) {
            index.value = (index.value + 1) % images.value.length
        }
    }, interval)
})

onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
})
</script>

<style lang="scss" scoped>
.v-carousel {
    position: relative;
    height: 100%;
    overflow: hidden;
    background: rgba(8, 34, 63, 0.35);
}

.carousel-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.carousel-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: rgba(220, 230, 242, 0.5);
    font-size: 12px;
}

.carousel-dots {
    position: absolute;
    right: 8px;
    bottom: 8px;
    display: flex;
    gap: 4px;
}

.dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.4);

    &.active {
        background: #409eff;
    }
}
</style>
