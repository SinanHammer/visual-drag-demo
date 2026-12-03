<template>
    <div class="attr-list">
        <CommonAttr></CommonAttr>
        <el-form>
            <el-form-item label="图片列表">
                <el-input
                    v-model="imagesText"
                    type="textarea"
                    :rows="5"
                    placeholder="[&quot;https://example.com/a.png&quot;, &quot;https://example.com/b.png&quot;]"
                />
            </el-form-item>
            <el-form-item label="切换间隔">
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

const imagesText = computed({
    get: () => JSON.stringify(curComponent.value.propValue.images ?? [], null, 1),
    set: (raw) => {
        try {
            const value = JSON.parse(raw)
            if (Array.isArray(value)) curComponent.value.propValue.images = value
        } catch {
            /* 输入中间态保留旧值 */
        }
    },
})
</script>
