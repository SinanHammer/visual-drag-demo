<template>
    <div ref="listRef" class="ai-message-list">
        <template v-if="messages.length">
            <MessageItem
                v-for="message in messages"
                :key="message.id"
                :message="message"
                @preview="$emit('preview', $event)"
                @insert="$emit('insert', $event)"
            />
        </template>
        <div v-else class="empty-state">
            <p class="empty-title">用自然语言描述你需要的大屏</p>
            <div
                v-for="example in examples"
                :key="example"
                class="example-item"
                @click="$emit('pick', example)"
            >
                {{ example }}
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import MessageItem from './MessageItem.vue'

const props = defineProps({
    messages: {
        type: Array,
        required: true,
    },
})

defineEmits(['preview', 'insert', 'pick'])

const listRef = ref(null)

const examples = [
    '创建一个销售监控大屏，展示各区域销售额对比（柱状图）与月度趋势（折线图）',
    '做一个中国人口分布可视化大屏，包含地图底图与主要城市间迁徙流向图',
    '生成一个实时监控面板：状态卡片 + 告警列表 + 趋势图',
]

// 新消息出现时自动滚到底部
watch(
    () => props.messages.length,
    async () => {
        await nextTick()
        if (listRef.value) {
            listRef.value.scrollTop = listRef.value.scrollHeight
        }
    },
)
</script>

<style lang="scss" scoped>
.ai-message-list {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;

    &::-webkit-scrollbar {
        width: 6px;
    }

    &::-webkit-scrollbar-thumb {
        background: var(--ed-border);
        border-radius: 3px;
    }

    &::-webkit-scrollbar-thumb:hover {
        background: var(--ed-text-3);
    }
}

.empty-state {
    margin: auto;
    text-align: center;
    padding: 0 12px;

    .empty-title {
        font-size: 13px;
        color: var(--ed-text-2);
        margin-bottom: 16px;
    }

    .example-item {
        font-size: 12px;
        color: var(--ed-text-3);
        background: var(--ed-bg-elevated);
        border: 1px solid var(--ed-border);
        border-radius: var(--ed-radius-control);
        padding: 8px 10px;
        margin-bottom: 8px;
        cursor: pointer;
        transition: border-color var(--ed-duration-fast, 0.15s) ease, color 0.15s ease;
        text-align: left;

        &:hover {
            border-color: var(--ed-accent);
            color: var(--ed-text-2);
        }
    }
}
</style>
