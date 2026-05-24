<template>
    <div class="ai-generator">
        <el-button
            type="primary"
            @click="openDialog"
            size="small"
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
                                type="textarea"
                                v-model="userInput"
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
                            @click="generate"
                            :loading="loading"
                        >
                            立即生成
                        </el-button>
                    </template>
                    <template v-if="stage === 'preview'">
                        <el-button @click="regenerate">重新生成</el-button>
                        <el-button 
                            type="primary" 
                            @click="confirmInsert"
                            :disabled="hasValidationErrors"
                            :title="hasValidationErrors ? '请修复验证问题后再添加' : ''"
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
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useMainStore } from '@/store'
import generateID from '@/utils/generateID'
import { validateComponent, validateAndClamp } from '@/schemas/component.schema'
import { validateComponentsAgainstExisting, validateRequiredFields } from '@/utils/componentValidator'
import AIPreview from './AIPreview.vue'

const store = useMainStore()

const dialogVisible = ref(false)
const userInput = ref('')
const loading = ref(false)
const progress = ref(0)
const progressStatus = ref(undefined)
const loadingText = ref('')
const retryCount = ref(0)

// 阶段控制: 'input' | 'preview'
const stage = ref('input')
const previewComponents = ref([])
const componentStates = ref([])
const showDetailedPreview = ref(false)
const isConfirming = ref(false)

// 预览画布缩放（适配 dialog 宽度）
const PREVIEW_MAX_WIDTH = 620
const previewScale = computed(() => {
    const canvas = store.canvasStyleData
    return Math.min(1, PREVIEW_MAX_WIDTH / canvas.width)
})
const previewCanvasWidth = computed(() => store.canvasStyleData.width * previewScale.value)
const previewCanvasHeight = computed(() => store.canvasStyleData.height * previewScale.value)

const hasValidationErrors = computed(() => {
    return componentStates.value.some(state => !state.isValid)
})

const validationErrors = computed(() => {
    return componentStates.value
        .map((state, index) => ({ index, ...state }))
        .filter(item => item.errors && item.errors.length > 0)
})

const getPreviewItemStyle = (comp) => {
    const s = previewScale.value
    return {
        left: (comp.style.left || 0) * s + 'px',
        top: (comp.style.top || 0) * s + 'px',
        width: (comp.style.width || 100) * s + 'px',
        height: (comp.style.height || 60) * s + 'px',
    }
}

const openDialog = () => {
    dialogVisible.value = true
    userInput.value = ''
    loading.value = false
    progress.value = 0
    progressStatus.value = undefined
    stage.value = 'input'
    previewComponents.value = []
    componentStates.value = []
    retryCount.value = 0
}

const handleCancel = () => {
    if (stage.value === 'preview') {
        stage.value = 'input'
        previewComponents.value = []
        componentStates.value = []
    } else {
        dialogVisible.value = false
    }
}

const buildCanvasContext = () => {
    const canvas = store.canvasStyleData
    const components = store.componentData

    return {
        width: canvas.width,
        height: canvas.height,
        existingCount: components.length,
        availableSpace: calculateAvailableSpace(components, canvas),
        hasMapComponent: components.some(c =>
            ['VMap', 'VHeatmap', 'VFlowMap', 'VAdminMap'].includes(c.component)
        )
    }
}

const calculateAvailableSpace = (components, canvas) => {
    const usedArea = components.reduce((sum, comp) => {
        return sum + (comp.style?.width || 200) * (comp.style?.height || 150)
    }, 0)
    const totalArea = canvas.width * canvas.height
    const availablePercent = ((totalArea - usedArea) / totalArea * 100).toFixed(1)
    return `约 ${availablePercent}%`
}

const buildEnhancedPrompt = (userPrompt, canvasInfo) => {
    return `${userPrompt}

【画布约束信息】
- 画布尺寸: ${canvasInfo.width} x ${canvasInfo.height}px
- 已有组件数: ${canvasInfo.existingCount}
- 可用空间估算: ${canvasInfo.availableSpace}

【布局要求】
- 所有组件必须在画布范围内 (left >= 0, top >= 0, left+width <= ${canvasInfo.width}, top+height <= ${canvasInfo.height})
- 组件之间不要重叠（至少间隔 20px）
- 合理分配位置，保持视觉平衡
${canvasInfo.hasMapComponent ? '- 当前已有地图组件，新组件应避免与地图重叠' : ''}
- 如果涉及地理/地图相关需求，请使用 GIS 组件类型（VMap, VHeatmap, VFlowMap, VAdminMap）

请根据以上约束生成符合要求的组件配置。
`.trim()
}

/**
 * 带重试的 API 调用
 */
const fetchWithRetry = async (prompt, maxRetries = 2) => {
    let lastError = null

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            if (attempt > 0) {
                retryCount.value = attempt
                loadingText.value = `第 ${attempt} 次重试...`
                // 指数退避等待
                await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt - 1)))
            }

            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt })
            })

            if (!response.ok) {
                const errorText = await response.text()
                throw new Error(`请求失败 (${response.status}): ${errorText}`)
            }

            const result = await response.json()
            if (!result.success) {
                throw new Error(result.error || '生成失败')
            }

            if (!Array.isArray(result.data) || result.data.length === 0) {
                throw new Error('AI 返回数据为空或格式错误')
            }

            return result.data
        } catch (error) {
            lastError = error
            if (attempt < maxRetries) {
                console.warn(`AI 生成第 ${attempt + 1} 次失败，准备重试:`, error.message)
            }
        }
    }

    throw lastError
}

/**
 * 规范化组件数据
 */
const normalizeComponent = (component) => {
    component.id = generateID()
    component.animations = component.animations || []
    component.events = component.events || {}
    if (Array.isArray(component.events)) {
        component.events = {}
    }
    component.groupStyle = component.groupStyle || {}
    component.isLock = component.isLock === undefined ? false : component.isLock
    component.isHide = false
    component.collapseName = component.collapseName || 'style'

    if (!component.linkage || Object.keys(component.linkage).length === 0) {
        component.linkage = {
            duration: 0,
            data: [{
                id: '',
                label: '',
                event: '',
                style: [{ key: '', value: '' }],
            }],
        }
    }

    component.style = {
        rotate: 0,
        opacity: 1,
        ...component.style
    }

    return component
}

const generate = async () => {
    if (!userInput.value.trim()) {
        ElMessage.warning('请输入需求描述')
        return
    }

    loading.value = true
    progress.value = 20
    loadingText.value = '正在调用 AI 服务...'
    retryCount.value = 0

    try {
        const canvasInfo = buildCanvasContext()
        const enhancedPrompt = buildEnhancedPrompt(userInput.value, canvasInfo)

        progress.value = 40
        loadingText.value = 'AI 正在生成配置...'

        const rawComponents = await fetchWithRetry(enhancedPrompt)

        progress.value = 60
        loadingText.value = '正在校验数据...'

        const canvas = store.canvasStyleData
        const validComponents = []

        rawComponents.forEach((component) => {
            const normalized = normalizeComponent(component)

            // 校验
            const validation = validateComponent(normalized)
            if (!validation.valid) {
                console.warn('AI 生成组件校验失败:', validation.errors)
                return
            }

            // Clamp 到画布范围
            const clamped = validateAndClamp(normalized, canvas)
            Object.assign(normalized.style, clamped.style)
            validComponents.push(normalized)
        })

        if (validComponents.length === 0) {
            throw new Error('所有生成的组件均校验失败')
        }

        progress.value = 75
        loadingText.value = '验证组件配置...'

        // ✨ 验证组件与现有组件的冲突
        const validationResults = validateComponentsAgainstExisting(
            validComponents,
            store.componentData,
            canvas,
            20 // minSpacing
        )

        // 检查是否有无效的组件
        const invalidComponents = validationResults.filter(r => !r.isValid)
        if (invalidComponents.length > 0) {
            console.warn('生成的组件存在验证问题:', invalidComponents)
            ElMessage.warning(`${invalidComponents.length} 个组件存在问题，已在预览中标记`)
        }

        // 保存验证结果
        componentStates.value = validationResults

        // 进入预览阶段
        previewComponents.value = validComponents
        stage.value = 'preview'
        progress.value = 100
        progressStatus.value = 'success'
        loadingText.value = invalidComponents.length > 0 ? '生成完成，请处理问题' : '生成完成，请确认预览'

    } catch (error) {
        console.error('AI 生成失败:', error)
        progressStatus.value = 'exception'
        ElMessage.error('生成失败：' + error.message)
    } finally {
        setTimeout(() => {
            loading.value = false
            progress.value = 0
        }, 800)
    }
}

const regenerate = () => {
    stage.value = 'input'
    previewComponents.value = []
    componentStates.value = []
    generate()
}

const confirmInsert = () => {
    previewComponents.value.forEach((component) => {
        store.addComponent({
            component,
            index: store.componentData.length
        })
    })

    store.recordSnapshot()

    ElMessage.success(`已添加 ${previewComponents.value.length} 个组件到画布`)
    previewComponents.value = []
    componentStates.value = []
    dialogVisible.value = false
}

const confirmInsertDetailed = async () => {
    isConfirming.value = true
    try {
        previewComponents.value.forEach((component) => {
            store.addComponent({
                component,
                index: store.componentData.length
            })
        })

        store.recordSnapshot()

        ElMessage.success(`已添加 ${previewComponents.value.length} 个组件到画布`)
        previewComponents.value = []
        componentStates.value = []
        showDetailedPreview.value = false
        dialogVisible.value = false
    } finally {
        isConfirming.value = false
    }
}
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
                background: rgba(64, 158, 255, 0.15);
                border: 1px solid rgba(64, 158, 255, 0.5);
                border-radius: 3px;
                display: flex;
                align-items: center;
                justify-content: center;
                overflow: hidden;
                transition: all 0.3s ease;

                &.invalid {
                    background: rgba(245, 108, 108, 0.15);
                    border-color: rgba(245, 108, 108, 0.5);

                    .preview-label {
                        color: #f56c6c;
                    }
                }

                &:hover {
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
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
