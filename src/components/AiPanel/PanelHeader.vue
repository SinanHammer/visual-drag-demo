<template>
    <div class="ai-panel-header">
        <div class="title-wrap">
            <span class="accent-dot" />
            <span class="title">AI 助手</span>
        </div>
        <div class="actions">
            <el-button
                text
                size="small"
                :disabled="!hasMessages"
                @click="$emit('clear')"
            >
                清空
            </el-button>
            <el-button
                text
                size="small"
                :icon="Close"
                @click="$emit('close')"
            />
        </div>
    </div>
</template>

<script setup>
import { Close } from '@element-plus/icons-vue'

defineProps({
    hasMessages: {
        type: Boolean,
        default: false,
    },
})

defineEmits(['clear', 'close'])
</script>

<style lang="scss" scoped>
.ai-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid var(--ed-border);
    flex-shrink: 0;

    .title-wrap {
        display: flex;
        align-items: center;
        gap: 8px;

        .accent-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: var(--ed-accent);
            box-shadow: 0 0 6px var(--ed-accent-weak);
        }

        .title {
            font-size: 14px;
            font-weight: 600;
            color: var(--ed-text-1);
        }
    }

    .actions {
        display: flex;
        align-items: center;
    }
}
</style>
