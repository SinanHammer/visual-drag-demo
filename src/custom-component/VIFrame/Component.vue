<template>
    <div class="v-iframe">
        <iframe
            v-if="propValue.url"
            :src="propValue.url"
            class="iframe-frame"
            frameborder="0"
            allowfullscreen
        ></iframe>
        <div v-else class="iframe-empty">配置嵌入页面地址</div>
    </div>
</template>

<script setup>
import { useOnEvent } from '../common/useOnEvent'

const props = defineProps({
    propValue: {
        type: Object,
        default: () => ({ url: '' }),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

useOnEvent(props)
</script>

<style lang="scss" scoped>
.v-iframe {
    height: 100%;
    background: rgba(8, 34, 63, 0.35);
}

.iframe-frame {
    width: 100%;
    height: 100%;
    border: 0;
    display: block;
}

.iframe-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: rgba(220, 230, 242, 0.5);
    font-size: 12px;
}
</style>
