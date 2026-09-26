<template>
    <div class="v-video">
        <video
            v-if="propValue.src"
            :src="propValue.src"
            class="video-player"
            :controls="propValue.controls !== false"
            :autoplay="propValue.autoplay === true"
            muted
            loop
        ></video>
        <div v-else class="video-empty">配置视频 / 监控流地址</div>
    </div>
</template>

<script setup>
import { useOnEvent } from '../common/useOnEvent'

const props = defineProps({
    propValue: {
        type: Object,
        default: () => ({ src: '', controls: true, autoplay: false }),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

useOnEvent(props)
</script>

<style lang="scss" scoped>
.v-video {
    height: 100%;
    background: rgba(8, 34, 63, 0.35);
}

.video-player {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.video-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: rgba(220, 230, 242, 0.5);
    font-size: 12px;
}
</style>
