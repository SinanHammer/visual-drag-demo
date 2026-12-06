<template>
    <div
        class="message-item"
        :class="message.role === 'user' ? 'user' : 'ai'"
    >
        <!-- 用户消息 -->
        <div v-if="message.role === 'user'" class="user-bubble">
            {{ message.text }}
        </div>

        <!-- AI 消息 -->
        <div v-else class="ai-card">
            <template v-if="message.status === 'pending'">
                <span class="pending-text">正在生成…</span>
            </template>

            <template v-else-if="message.status === 'failed'">
                <span class="failed-text">{{ message.text }}</span>
            </template>

            <template v-else>
                <p class="summary-text">{{ displayText }}</p>
                <div v-if="message.components.length" class="component-chips">
                    <span
                        v-for="(comp, index) in visibleChips"
                        :key="index"
                        class="chip"
                        :class="{ invalid: !message.componentStates[index]?.isValid }"
                    >
                        {{ comp.label || comp.component }}
                    </span>
                    <span
                        v-if="message.components.length > maxChips"
                        class="chip more"
                    >
                        +{{ message.components.length - maxChips }}
                    </span>
                </div>
                <div class="card-actions">
                    <el-button
                        size="small"
                        :disabled="!typingDone"
                        @click="$emit('preview', message)"
                    >
                        预览
                    </el-button>
                    <el-button
                        size="small"
                        type="primary"
                        :disabled="!typingDone || message.inserted"
                        @click="$emit('insert', message)"
                    >
                        {{ message.inserted ? '已插入' : '插入画布' }}
                    </el-button>
                </div>
            </template>
        </div>
    </div>
</template>

<script>
// 模块级：面板 v-if 重挂载后历史消息不重播打字机动画
const animatedIds = new Set()
</script>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
    message: {
        type: Object,
        required: true,
    },
})

defineEmits(['preview', 'insert'])

const maxChips = 6
const displayText = ref('')
const typingDone = ref(false)

let timer = null

const stopTypewriter = () => {
    if (timer) {
        clearInterval(timer)
        timer = null
    }
}

const beginTypewriter = () => {
    if (animatedIds.has(props.message.id)) {
        // 已播放过（面板关闭重开重挂载）：直接完整呈现
        displayText.value = props.message.text
        typingDone.value = true
        return
    }
    animatedIds.add(props.message.id)
    const text = props.message.text
    if (!text) {
        typingDone.value = true
        return
    }
    // 总时长约 1.2s 上限，按字符数分配步长
    const step = Math.max(8, Math.floor(1200 / text.length))
    let index = 0
    timer = setInterval(() => {
        index += 1
        displayText.value = text.slice(0, index)
        if (index >= text.length) {
            stopTypewriter()
            typingDone.value = true
        }
    }, step)
}

onMounted(() => {
    if (props.message.status === 'success') {
        beginTypewriter()
    }
})

// 生成完成时组件不重挂载（消息从 pending 就地转为 success），需 watch 触发动画
watch(
    () => props.message.status,
    (status) => {
        if (status === 'success') {
            beginTypewriter()
        }
    },
)

onBeforeUnmount(stopTypewriter)

const visibleChips = computed(() => props.message.components.slice(0, maxChips))
</script>

<style lang="scss" scoped>
.message-item {
    display: flex;

    &.user {
        justify-content: flex-end;

        .user-bubble {
            max-width: 85%;
            background: var(--ed-accent-weak);
            border: 1px solid var(--ed-accent);
            color: var(--ed-text-1);
            border-radius: var(--ed-radius-panel);
            border-top-right-radius: var(--ed-radius-control);
            padding: 8px 10px;
            font-size: 13px;
            line-height: 1.6;
            white-space: pre-wrap;
            word-break: break-all;
        }
    }

    &.ai {
        justify-content: flex-start;

        .ai-card {
            max-width: 100%;
            width: 100%;
            background: var(--ed-bg-elevated);
            border: 1px solid var(--ed-border);
            border-radius: var(--ed-radius-panel);
            border-top-left-radius: var(--ed-radius-control);
            padding: 10px 12px;
            font-size: 13px;
        }
    }
}

.pending-text {
    color: var(--ed-text-2);
    font-family: var(--ed-font-mono);
    font-size: 12px;
}

.failed-text {
    color: var(--ed-danger);
    font-size: 12px;
    line-height: 1.6;
    word-break: break-all;
}

.summary-text {
    margin: 0;
    color: var(--ed-text-1);
    line-height: 1.6;
    min-height: 1.6em;
}

.component-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;

    .chip {
        font-size: 11px;
        padding: 2px 8px;
        border-radius: var(--ed-radius-control);
        background: var(--ed-accent-weak);
        color: var(--ed-accent);
        font-family: var(--ed-font-mono);

        &.invalid {
            background: rgb(245, 108, 108, 0.12);
            color: var(--ed-danger);
        }

        &.more {
            background: transparent;
            border: 1px dashed var(--ed-border);
            color: var(--ed-text-3);
        }
    }
}

.card-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 10px;
}
</style>
