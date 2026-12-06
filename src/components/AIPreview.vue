<template>
    <el-dialog
        :model-value="visible"
        title="预览生成的组件"
        width="90%"
        class="ai-preview-dialog"
        @update:model-value="handleVisibleChange"
    >
        <div class="preview-container">
            <!-- Canvas Preview -->
            <div class="preview-section">
                <h4 class="section-title">📐 画布预览</h4>
                <div class="preview-canvas" :style="canvasStyle">
                    <div
                        v-for="(component, index) in components"
                        :key="index"
                        class="preview-component"
                        :class="{ 
                            invalid: !componentStates[index]?.isValid,
                            overlapping: componentStates[index]?.isOverlapping
                        }"
                        :style="getComponentStyle(component)"
                        :title="component.label || component.component"
                    >
                        <div class="component-label">
                            {{ truncateText(component.label || component.component, 15) }}
                        </div>
                        <div v-if="!componentStates[index]?.isValid" class="error-badge">
                            ⚠️
                        </div>
                    </div>
                </div>
            </div>

            <!-- Component Details -->
            <div class="preview-section">
                <h4 class="section-title">📋 组件详情</h4>
                <div class="components-list">
                    <div
                        v-for="(component, index) in components"
                        :key="index"
                        class="component-item"
                        :class="{ invalid: !componentStates[index]?.isValid }"
                    >
                        <div class="component-header">
                            <span class="component-index">{{ index + 1 }}</span>
                            <span class="component-type">{{ component.component }}</span>
                            <span class="component-name">{{ component.label }}</span>
                            <span v-if="componentStates[index]?.isValid" class="status-badge success">
                                ✓ 有效
                            </span>
                            <span v-else class="status-badge error">
                                ✗ 无效
                            </span>
                        </div>
                        <div v-if="componentStates[index]?.errors?.length" class="component-errors">
                            <div v-for="error in componentStates[index].errors" :key="error" class="error-item">
                                • {{ error }}
                            </div>
                        </div>
                        <div class="component-position">
                            Position: ({{ component.style?.left }}, {{ component.style?.top }})
                            | Size: {{ component.style?.width }} × {{ component.style?.height }}
                        </div>
                    </div>
                </div>
            </div>

            <!-- Error Summary -->
            <div v-if="hasErrors" class="preview-section error-section">
                <h4 class="section-title error">🔴 检测到的问题</h4>
                <el-alert
                    :title="`共 ${invalidComponentCount} 个组件存在问题`"
                    type="error"
                    :closable="false"
                    show-icon
                >
                    <div class="error-summary">
                        <div v-for="(error, idx) in errorSummary" :key="idx" class="error-group">
                            <strong>{{ components[error.index].label || components[error.index].component }}</strong>
                            <ul class="error-list">
                                <li v-for="msg in error.errors" :key="msg">{{ msg }}</li>
                            </ul>
                        </div>
                    </div>
                </el-alert>
            </div>

            <!-- Success Message -->
            <div v-else class="preview-section success-section">
                <el-alert
                    :title="`✅ 所有 ${components.length} 个组件均符合要求`"
                    type="success"
                    :closable="false"
                    show-icon
                />
            </div>
        </div>

        <template #footer>
            <span class="dialog-footer">
                <el-button @click="emit('close')">取消</el-button>
                <el-button
                    type="primary"
                    :disabled="hasErrors"
                    :loading="isConfirming"
                    @click="handleConfirm"
                >
                    {{ hasErrors ? '请修复问题再确认' : '确认添加' }}
                </el-button>
            </span>
        </template>
    </el-dialog>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    visible: {
        type: Boolean,
        default: false,
    },
    components: {
        type: Array,
        required: true,
    },
    canvas: {
        type: Object,
        default: () => ({ width: 1200, height: 740 }),
    },
    componentStates: {
        type: Array,
        required: true,
    },
    isConfirming: {
        type: Boolean,
        default: false,
    },
})

const emit = defineEmits(['close', 'confirm'])

const canvasStyle = computed(() => ({
    width: `${props.canvas?.width || 1200}px`,
    height: `${props.canvas?.height || 740}px`,
    border: '2px solid #dcdfe6',
    position: 'relative',
    backgroundColor: '#fafafa',
    backgroundImage: `
        linear-gradient(0deg, transparent 24%, rgba(200, 200, 200, .05) 25%, rgba(200, 200, 200, .05) 26%, transparent 27%, transparent 74%, rgba(200, 200, 200, .05) 75%, rgba(200, 200, 200, .05) 76%, transparent 77%, transparent),
        linear-gradient(90deg, transparent 24%, rgba(200, 200, 200, .05) 25%, rgba(200, 200, 200, .05) 26%, transparent 27%, transparent 74%, rgba(200, 200, 200, .05) 75%, rgba(200, 200, 200, .05) 76%, transparent 77%, transparent)
    `,
    backgroundSize: '50px 50px',
    overflow: 'hidden',
}))

const getComponentStyle = (component) => {
    const style = component.style || {}
    return {
        left: `${style.left || 0}px`,
        top: `${style.top || 0}px`,
        width: `${style.width || 200}px`,
        height: `${style.height || 150}px`,
        position: 'absolute',
        border: '1px solid var(--ed-accent)',
        backgroundColor: 'var(--ed-accent-weak)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '4px',
        fontSize: '12px',
        color: 'var(--ed-text-1)',
        transition: 'all 0.3s ease',
    }
}

const hasErrors = computed(() => {
    return props.componentStates?.some(state => !state.isValid)
})

const invalidComponentCount = computed(() => {
    return props.componentStates?.filter(state => !state.isValid).length || 0
})

const errorSummary = computed(() => {
    return props.componentStates
    ?.map((state, index) => ({
        index,
        errors: state.errors || [],
    }))
    .filter(item => item.errors.length > 0) || []
})

const truncateText = (text, maxLen) => {
    if (text.length > maxLen) {
        return text.substring(0, maxLen - 2) + '..'
    }
    return text
}

const handleConfirm = () => {
    if (!hasErrors.value) {
        emit('confirm')
    }
}

const handleVisibleChange = (nextVisible) => {
    if (!nextVisible) {
        emit('close')
    }
}
</script>

<style lang="scss" scoped>
.ai-preview-dialog {
    :deep(.el-dialog__body) {
        padding: 20px;
        max-height: 70vh;
        overflow-y: auto;
    }
}

.preview-container {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.preview-section {
    padding: 16px;
    border: 1px solid var(--ed-border);
    border-radius: var(--ed-radius-control);
    background: var(--ed-bg-elevated);

    .section-title {
        margin: 0 0 12px;
        font-size: 14px;
        font-weight: 600;
        color: var(--ed-text-1);

        &.error {
            color: var(--ed-danger);
        }
    }
}

.error-section {
    background: rgb(245, 108, 108, 0.08);
    border-color: rgb(245, 108, 108, 0.35);
}

.success-section {
    background: var(--ed-accent-weak);
    border-color: var(--ed-accent);
}

.preview-canvas {
    box-shadow: 0 2px 12px 0 rgb(0, 0, 0, 0.08);
    border-radius: 4px;
}

.preview-component {
    transition: all 0.3s ease;
    box-shadow: inset 0 0 0 1px var(--ed-accent-weak);

    &:hover {
        box-shadow: inset 0 0 0 2px var(--ed-accent), 0 2px 8px rgb(0, 0, 0, 0.15);
        z-index: 10;
    }

    &.invalid {
        border-color: var(--ed-danger) !important;
        background-color: rgb(245, 108, 108, 0.1) !important;
        box-shadow: inset 0 0 0 1px var(--ed-danger);

        &:hover {
            box-shadow: inset 0 0 0 2px var(--ed-danger), 0 2px 8px rgb(245, 108, 108, 0.3);
        }
    }

    &.overlapping {
        opacity: 0.8;
    }
}

.component-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: 4px;
    text-align: center;
    font-weight: 500;
}

.error-badge {
    position: absolute;
    top: 2px;
    right: 2px;
    font-size: 16px;
    background: rgb(255, 255, 255, 0.9);
    border-radius: 50%;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.components-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.component-item {
    padding: 12px;
    border: 1px solid var(--ed-border);
    border-radius: var(--ed-radius-control);
    background: var(--ed-bg-panel);
    font-size: 12px;

    &.invalid {
        border-color: var(--ed-danger);
        background: rgb(245, 108, 108, 0.08);
    }

    &:hover {
        background: var(--ed-bg-elevated);
    }
}

.component-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;

    .component-index {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        background: var(--ed-accent);
        color: var(--ed-bg-base);
        border-radius: 50%;
        font-size: 11px;
        font-weight: 600;
        flex-shrink: 0;
    }

    .component-type {
        padding: 2px 8px;
        background: var(--ed-accent-weak);
        color: var(--ed-accent);
        border-radius: 3px;
        font-weight: 500;
    }

    .component-name {
        flex: 1;
        color: var(--ed-text-1);
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .status-badge {
        padding: 2px 8px;
        border-radius: 3px;
        font-size: 11px;
        font-weight: 600;

        &.success {
            background: rgb(103, 194, 58, 0.12);
            color: var(--ed-success);
        }

        &.error {
            background: rgb(245, 108, 108, 0.12);
            color: var(--ed-danger);
        }
    }
}

.component-errors {
    margin: 8px 0;
    padding: 8px;
    background: rgb(245, 108, 108, 0.05);
    border-left: 2px solid var(--ed-danger);
    border-radius: 2px;
}

.error-item {
    color: var(--ed-danger);
    font-size: 12px;
    line-height: 1.5;

    &:not(:last-child) {
        margin-bottom: 4px;
    }
}

.component-position {
    color: var(--ed-text-2);
    font-size: 11px;
    margin-top: 6px;
    font-family: var(--ed-font-mono);
}

.error-summary {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 12px;
}

.error-group {
    strong {
        display: block;
        margin-bottom: 4px;
        color: var(--ed-text-1);
    }
}

.error-list {
    margin: 4px 0;
    padding-left: 20px;
    color: var(--ed-danger);
    font-size: 12px;

    li {
        margin: 2px 0;
    }
}

.dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}
</style>
