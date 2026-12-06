<template>
    <div class="ai-input-bar">
        <el-input
            :model-value="modelValue"
            type="textarea"
            :autosize="{ minRows: 2, maxRows: 4 }"
            placeholder="描述你的需求，Ctrl + Enter 生成"
            @update:model-value="$emit('update:modelValue', $event)"
            @keydown.ctrl.enter.prevent="emitGenerate"
        />
        <div class="actions">
            <el-button
                v-if="showCancel"
                size="small"
                @click="$emit('cancel')"
            >
                {{ cancelLabel }}
            </el-button>
            <el-button
                size="small"
                type="primary"
                :loading="loading"
                :disabled="!modelValue.trim() && !loading"
                @click="emitGenerate"
            >
                生成
            </el-button>
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    modelValue: {
        type: String,
        default: '',
    },
    loading: {
        type: Boolean,
        default: false,
    },
    stage: {
        type: String,
        default: 'input',
    },
})

const emit = defineEmits(['update:modelValue', 'generate', 'cancel'])

const showCancel = computed(() => props.loading || props.stage === 'preview')

const cancelLabel = computed(() => {
    if (props.stage === 'preview') return '返回'
    return '取消'
})

const emitGenerate = () => {
    if (!props.loading) {
        emit('generate')
    }
}
</script>

<style lang="scss" scoped>
.ai-input-bar {
    padding: 12px 16px;
    border-top: 1px solid var(--ed-border);
    flex-shrink: 0;

    .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 8px;
    }
}
</style>
