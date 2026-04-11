<template>
    <div class="line-shape"></div>
</template>

<script setup>
import { useOnEvent } from '../common/useOnEvent'

// 使用 OnEvent 组合式函数
useOnEvent({})
</script>

<style lang="scss" scoped>
.line-shape {
    width: 100%;
    height: 100%;
    overflow: auto;
}
</style>
