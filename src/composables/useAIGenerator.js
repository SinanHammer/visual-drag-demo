import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useMainStore } from '@/store'
import { validateComponent, validateAndClamp } from '@/schemas/component.schema'
import { validateComponentsAgainstExisting, validateRequiredFields } from '@/utils/componentValidator'
import {
    buildCanvasContext,
    buildEnhancedPrompt,
    normalizeComponent,
    fetchGeneratedComponents,
} from '@/utils/aiGeneration'

/**
 * AI 辅助生成的编排层：对话框状态、生成流程、预览与确认入库
 * 纯逻辑见 @/utils/aiGeneration
 * @returns AI 对话框的全部响应式状态与操作方法
 */
export function useAIGenerator() {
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
            const canvasInfo = buildCanvasContext(store.canvasStyleData, store.componentData)
            const enhancedPrompt = buildEnhancedPrompt(userInput.value, canvasInfo)

            progress.value = 40
            loadingText.value = 'AI 正在生成配置...'

            const rawComponents = await fetchGeneratedComponents(enhancedPrompt, {
                onRetry: (attempt) => {
                    retryCount.value = attempt
                    loadingText.value = `第 ${attempt} 次重试...`
                },
            })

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
                20, // minSpacing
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
                index: store.componentData.length,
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
                    index: store.componentData.length,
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

    return {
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
        previewScale,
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
    }
}
