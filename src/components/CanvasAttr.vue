<template>
    <div class="attr-container">
        <p class="title">
            <span class="title-accent"></span>
            画布属性
        </p>
        <el-form style="padding: 16px 20px;" label-width="72px">
            <el-form-item v-for="(key, index) in Object.keys(options)" :key="index" :label="options[key]">
                <el-color-picker v-if="isIncludesColor(key)" v-model="canvasStyleData[key]" show-alpha></el-color-picker>
                <el-input v-else v-model.number="canvasStyleData[key]" type="number" />
            </el-form-item>
        </el-form>
    </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useMainStore } from '@/store'
import { storeToRefs } from 'pinia'

const store = useMainStore()
const { canvasStyleData } = storeToRefs(store)

const options = reactive({
    color: '颜色',
    opacity: '不透明度',
    backgroundColor: '背景色',
    fontSize: '字体大小',
})

const isIncludesColor = (str) => {
    return str.toLowerCase().includes('color')
}
</script>

<style lang="scss">
.attr-container {
    .title {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 0;
        height: 44px;
        padding: 0 16px;
        border-bottom: 1px solid var(--ed-border);
        font-size: 14px;
        font-weight: 600;
        color: var(--text-color);

        .title-accent {
            display: inline-block;
            width: 3px;
            height: 16px;
            background: var(--title-accent-color, #409eff);
            border-radius: 2px;
        }
    }

    .el-form-item {
        margin-bottom: 14px;
    }
}
</style>
