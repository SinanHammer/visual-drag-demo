<template>
    <div class="ai-generator">
        <el-button
            type="primary"
            size="small"
            @click="openDialog"
        >
            AI 辅助生成
        </el-button>

        <el-dialog
            v-model="dialogVisible"
            title="AI 辅助生成大屏"
            width="700px"
            :close-on-click-modal="false"
        >
            <div class="ai-content">
                <!-- 输入阶段 -->
                <template v-if="stage === 'input'">
                    <el-alert
                        title="提示"
                        type="info"
                        :closable="false"
                        show-icon
                        class="mb-4"
                    >
                        <template #default>
                            请用自然语言描述你需要的大屏，例如：
                            <br>
                            <code>"创建一个销售监控大屏，需要展示各区域销售额对比（柱状图）、月度趋势（折线图）、产品占比（饼图），配色要求科技感蓝色系"</code>
                            <br><br>
                            <strong>支持 GIS 场景：</strong>
                            <br>
                            <code>"创建一个中国人口分布可视化大屏，包含地图底图、各省市人口热力图、主要城市间人口迁徙流向图"</code>
                        </template>
                    </el-alert>

                    <el-form label-width="0">
                        <el-form-item>
                            <el-input
                                v-model="userInput"
                                type="textarea"
                                :rows="6"
                                placeholder="请输入你的需求描述..."
                                @keydown.ctrl.enter="generate"
                            />
                        </el-form-item>
                    </el-form>
                </template>

                <!-- 加载阶段 -->
                <div v-if="loading" class="loading">
                    <el-progress :percentage="progress" :status="progressStatus" />
                    <p class="loading-text">{{ loadingText }}</p>
                    <p v-if="retryCount > 0" class="retry-text">第 {{ retryCount }} 次重试...</p>
                </div>

                <!-- 预览阶段 -->
                <template v-if="stage === 'preview'">
                    <div class="preview-section">
                        <p class="preview-title">生成预览（{{ previewComponents.length }} 个组件）</p>
                        <div
                            class="preview-canvas"
                            :style="{
                                width: previewCanvasWidth + 'px',
                                height: previewCanvasHeight + 'px',
                            }"
                        >
                            <div
                                v-for="(comp, idx) in previewComponents"
                                :key="idx"
                                class="preview-item"
                                :class="{ invalid: !componentStates[idx]?.isValid }"
                                :style="getPreviewItemStyle(comp)"
                                :title="componentStates[idx]?.isValid ? comp.label || comp.component : (componentStates[idx]?.errors || []).join(', ')"
                            >
                                <span class="preview-label">{{ comp.label || comp.component }}</span>
                            </div>
                        </div>
                        <div v-if="hasValidationErrors" class="validation-warning">
                            <el-alert
                                type="warning"
                                :closable="false"
                                show-icon
                                title="检测到验证问题"
                            >
                                <div v-for="(error, idx) in validationErrors" :key="idx" class="error-item">
                                    <strong>{{ previewComponents[error.index]?.label }}</strong>: {{ error.errors.join(', ') }}
                                </div>
                            </el-alert>
                        </div>
                    </div>
                </template>
            </div>

            <template #footer>
                <span class="dialog-footer">
                    <el-button @click="handleCancel">取消</el-button>
                    <template v-if="stage === 'input'">
                        <el-button
                            type="primary"
                            :loading="loading"
                            @click="generate"
                        >
                            立即生成
                        </el-button>
                    </template>
                    <template v-if="stage === 'preview'">
                        <el-button @click="regenerate">重新生成</el-button>
                        <el-button 
                            type="primary" 
                            :disabled="hasValidationErrors"
                            :title="hasValidationErrors ? '请修复验证问题后再添加' : ''"
                            @click="confirmInsert"
                        >
                            确认添加到画布
                        </el-button>
                    </template>
                </span>
            </template>
        </el-dialog>

        <!-- 详细预览对话框 -->
        <AIPreview
            :visible="showDetailedPreview"
            :components="previewComponents"
            :canvas="store.canvasStyleData"
            :component-states="componentStates"
            :is-confirming="isConfirming"
            @close="showDetailedPreview = false"
            @confirm="confirmInsertDetailed"
        />
    </div>
</template>

<script setup>
import AIPreview from './AIPreview.vue'
import { useAIGenerator } from '@/composables/useAIGenerator'

const {
    store,
    dialogVisible,
    userInput,
    loading,
    progress,
    progressStatus,
    loadingText,
    retryCount,
    stage,
    previewComponents,
    componentStates,
    showDetailedPreview,
    isConfirming,
    previewCanvasWidth,
    previewCanvasHeight,
    hasValidationErrors,
    validationErrors,
    getPreviewItemStyle,
    openDialog,
    handleCancel,
    generate,
    regenerate,
    confirmInsert,
    confirmInsertDetailed,
} = useAIGenerator()
</script>

<style lang="scss" scoped>
.ai-generator {
    display: inline-block;

    .ai-content {
        .mb-4 {
            margin-bottom: 16px;
        }

        :deep(.el-alert__content) {
            text-align: center;
        }

        :deep(.el-alert__description) {
            text-align: center;
            line-height: 1.8;
        }

        code {
            display: inline-block;
            background: #f5f7fa;
            padding: 4px 8px;
            border-radius: 4px;
            color: #3b82f6;
            word-break: break-all;
            white-space: normal;
            margin-top: 8px;
            line-height: 1.6;
        }

        .loading {
            margin-top: 20px;

            .loading-text {
                text-align: center;
                margin-top: 10px;
                color: #666;
                font-size: 14px;
            }

            .retry-text {
                text-align: center;
                margin-top: 4px;
                color: #e6a23c;
                font-size: 12px;
            }
        }

        .preview-section {
            .preview-title {
                font-size: 14px;
                font-weight: 500;
                margin-bottom: 12px;
                color: #333;
            }

            .preview-canvas {
                position: relative;
                background: #f0f2f5;
                border: 1px dashed #c0c4cc;
                border-radius: 4px;
                margin: 0 auto;
                overflow: hidden;
            }

            .preview-item {
                position: absolute;
                background: rgb(64, 158, 255, 0.15);
                border: 1px solid rgb(64, 158, 255, 0.5);
                border-radius: 3px;
                display: flex;
                align-items: center;
                justify-content: center;
                overflow: hidden;
                transition: all 0.3s ease;

                &.invalid {
                    background: rgb(245, 108, 108, 0.15);
                    border-color: rgb(245, 108, 108, 0.5);

                    .preview-label {
                        color: #f56c6c;
                    }
                }

                &:hover {
                    box-shadow: 0 2px 8px rgb(0, 0, 0, 0.15);
                    z-index: 10;
                }
            }

            .preview-label {
                font-size: 10px;
                color: #409eff;
                text-align: center;
                word-break: break-all;
                padding: 2px;
            }

            .validation-warning {
                margin-top: 12px;

                .error-item {
                    font-size: 12px;
                    margin: 4px 0;
                    color: #606266;

                    strong {
                        color: #303133;
                    }
                }
            }
        }
    }
}

.dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}
</style>
