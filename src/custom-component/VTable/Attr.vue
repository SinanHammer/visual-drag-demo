<template>
    <div class="attr-list v-talbe-attr">
        <CommonAttr></CommonAttr>
        <EditTable></EditTable>
        <el-form>
            <el-form-item label="斑马纹">
                <el-switch v-model="propValue.stripe"></el-switch>
            </el-form-item>
            <el-form-item label="表头加粗">
                <el-switch v-model="propValue.thBold"></el-switch>
            </el-form-item>
        </el-form>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { useMainStore } from '@/store'
import CommonAttr from '@/custom-component/common/CommonAttr.vue'
import EditTable from './EditTable.vue'

const store = useMainStore()
const propValue = computed(() => store.curComponent.propValue)
</script>
