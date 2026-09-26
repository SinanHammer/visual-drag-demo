<template>
    <div class="attr-list">
        <CommonAttr></CommonAttr>
        <el-form>
            <el-form-item label="视频地址">
                <el-input v-model="curComponent.propValue.src" placeholder="https://.../stream.mp4" />
            </el-form-item>
            <el-form-item label="显示控件">
                <el-switch v-model="curComponent.propValue.controls" />
            </el-form-item>
            <el-form-item label="自动播放">
                <el-switch v-model="curComponent.propValue.autoplay" />
            </el-form-item>
        </el-form>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { useMainStore } from '@/store'
import CommonAttr from '@/custom-component/common/CommonAttr.vue'

const store = useMainStore()
const curComponent = computed(() => store.curComponent)
</script>
