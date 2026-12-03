<template>
    <div class="attr-list">
        <CommonAttr></CommonAttr>
        <el-form>
            <el-form-item label="列配置">
                <el-input
                    v-model="columnsText"
                    type="textarea"
                    :rows="4"
                    placeholder="[{&quot;key&quot;:&quot;name&quot;,&quot;label&quot;:&quot;名称&quot;},{&quot;key&quot;:&quot;value&quot;,&quot;label&quot;:&quot;数值&quot;}]"
                />
            </el-form-item>
            <el-form-item label="数据行">
                <el-input
                    v-model="rowsText"
                    type="textarea"
                    :rows="6"
                    placeholder="[{&quot;name&quot;:&quot;设备 A&quot;,&quot;value&quot;:&quot;98.2%&quot;}]"
                />
            </el-form-item>
            <el-form-item label="滚动间隔">
                <el-input-number v-model="curComponent.propValue.interval" :min="1000" :step="500" />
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

function parseOrKeep(raw, fallback) {
    try {
        const value = JSON.parse(raw)
        return Array.isArray(value) ? value : fallback
    } catch {
        return fallback
    }
}

const columnsText = computed({
    get: () => JSON.stringify(curComponent.value.propValue.columns ?? [], null, 1),
    set: (raw) => {
        curComponent.value.propValue.columns = parseOrKeep(
            raw,
            curComponent.value.propValue.columns,
        )
    },
})

const rowsText = computed({
    get: () => JSON.stringify(curComponent.value.propValue.rows ?? [], null, 1),
    set: (raw) => {
        curComponent.value.propValue.rows = parseOrKeep(raw, curComponent.value.propValue.rows)
    },
})
</script>
