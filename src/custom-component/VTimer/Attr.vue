<template>
    <div class="attr-list">
        <CommonAttr></CommonAttr>
        <el-form>
            <el-form-item label="显示日期">
                <el-switch v-model="curComponent.propValue.showDate" />
            </el-form-item>
            <el-form-item label="显示秒">
                <el-switch v-model="curComponent.propValue.showSeconds" />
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
