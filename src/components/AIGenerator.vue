<template>
    <el-button
        class="ai-entry"
        size="small"
        :class="{ opened: panelOpen }"
        @click="togglePanel"
    >
        AI 辅助生成
    </el-button>

    <Teleport to="body">
        <transition name="ai-panel-slide">
            <div v-if="panelOpen" class="ai-panel">
                <PanelHeader
                    :has-messages="messages.length > 0"
                    @clear="clearMessages"
                    @close="closePanel"
                />
                <MessageList
                    :messages="messages"
                    @preview="openMessagePreview"
                    @insert="insertMessageComponents"
                    @pick="userInput = $event"
                />
                <StatusIndicator
                    v-if="loading"
                    :phase="phase"
                    :retry-count="retryCount"
                />
                <InputBar
                    v-model="userInput"
                    :loading="loading"
                    :stage="stage"
                    @generate="generate"
                    @cancel="handleCancel"
                />
            </div>
        </transition>
    </Teleport>

    <!-- 详细预览：面板之上的二级弹窗，确认插入后面板常驻 -->
    <AIPreview
        :visible="showDetailedPreview"
        :components="previewComponents"
        :canvas="store.canvasStyleData"
        :component-states="componentStates"
        :is-confirming="isConfirming"
        @close="showDetailedPreview = false"
        @confirm="confirmInsertDetailed"
    />
</template>

<script setup>
import AIPreview from './AIPreview.vue'
import PanelHeader from './AiPanel/PanelHeader.vue'
import MessageList from './AiPanel/MessageList.vue'
import StatusIndicator from './AiPanel/StatusIndicator.vue'
import InputBar from './AiPanel/InputBar.vue'
import { useAIGenerator } from '@/composables/useAIGenerator'

const {
    store,
    panelOpen,
    messages,
    phase,
    userInput,
    loading,
    retryCount,
    stage,
    previewComponents,
    componentStates,
    showDetailedPreview,
    isConfirming,
    togglePanel,
    closePanel,
    clearMessages,
    openMessagePreview,
    insertMessageComponents,
    handleCancel,
    generate,
    confirmInsertDetailed,
} = useAIGenerator()
</script>

<style lang="scss">
// 面板与过渡均挂在 body（Teleport），用全局样式
.ai-panel {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: 380px;
    display: flex;
    flex-direction: column;
    background: var(--ed-bg-panel);
    border-left: 1px solid var(--ed-border);
    box-shadow: var(--ed-shadow-overlay);
    z-index: 1500;
}

.ai-panel-slide-enter-active,
.ai-panel-slide-leave-active {
    transition: transform 0.25s ease;
}

.ai-panel-slide-enter-from,
.ai-panel-slide-leave-to {
    transform: translateX(100%);
}
</style>

<style lang="scss" scoped>
.ai-entry {
    &.opened {
        background: var(--ed-accent-weak);
        border-color: var(--ed-accent);
        color: var(--ed-accent);
    }
}
</style>
