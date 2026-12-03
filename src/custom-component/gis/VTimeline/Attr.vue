<template>
    <div class="v-timeline-attr">
        <el-form label-width="80px" size="small">
            <el-form-item label="标题">
                <el-input v-model="element.propValue.title" placeholder="时间轴标题" />
            </el-form-item>
            <el-form-item label="时间序列">
                <el-input
                    v-model="timestampsText"
                    type="textarea"
                    :rows="4"
                    placeholder="每行一个时间点，如：&#10;2024-01&#10;2024-02&#10;2024-03"
                    @change="onTimestampsChange"
                />
            </el-form-item>
            <el-form-item label="深色模式">
                <el-switch v-model="element.propValue.darkMode" />
            </el-form-item>
        </el-form>
    </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
    element: {
        type: Object,
        required: true,
    },
})

const timestampsText = ref(
    (props.element.propValue.timestamps || []).join('\n'),
)

watch(() => props.element.propValue.timestamps, (val) => {
    timestampsText.value = (val || []).join('\n')
})

const onTimestampsChange = () => {
    props.element.propValue.timestamps = timestampsText.value
    .split('\n')
    .map(s => s.trim())
    .filter(s => s.length > 0)
}
</script>

<style scoped>
.v-timeline-attr {
  padding: 10px;
}
</style>
