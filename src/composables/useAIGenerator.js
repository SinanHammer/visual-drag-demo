import { ref, reactive, computed } from 'vue'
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
 * AI 辅助生成的编排层：面板状态、消息流、生成流程、预览与确认入库
 * 纯逻辑见 @/utils/aiGeneration
 * @returns AI 对话面板的全部响应式状态与操作方法
 */
export function useAIGenerator() {
    const store = useMainStore()

    // 面板开关
    const panelOpen = ref(false)
    // 消息流：{ id, role: 'user' | 'ai', status: 'pending' | 'success' | 'failed', text, components, componentStates, inserted }
    const messages = ref([])
    let messageSeq = 0
    const userInput = ref('')
    const loading = ref(false)
    const progress = ref(0)
    const progressStatus = ref(undefined)
    const retryCount = ref(0)
    // 进度条收尾定时器：可取消，避免新对话/清空后残留回写状态
    let progressTimer = null
    const clearProgressTimer = () => {
        if (progressTimer) {
            clearTimeout(progressTimer)
            progressTimer = null
        }
    }

    // 阶段控制: 'input' | 'preview'
    const stage = ref('input')
    const previewComponents = ref([])
    const componentStates = ref([])
    const showDetailedPreview = ref(false)
    const isConfirming = ref(false)

    // 阶段条 phase：由 stage + progress + progressStatus 派生
    // analyzing(分析中) → generating(生成中) → validating(校验中) → done(完成) / failed(失败)
    const phase = computed(() => {
        if (progressStatus.value === 'exception') return 'failed'
        if (stage.value === 'preview' && progress.value === 100) return 'done'
        if (!loading.value) return 'idle'
        if (progress.value < 40) return 'analyzing'
        if (progress.value < 60) return 'generating'
        return 'validating'
    })

    // 打开面板：保留历史消息，新一轮对话追加
    const openPanel = () => {
        panelOpen.value = true
    }

    const togglePanel = () => {
        panelOpen.value = !panelOpen.value
    }

    const closePanel = () => {
        panelOpen.value = false
    }

    // 清空：只清消息流并回到输入阶段，面板保持打开
    const clearMessages = () => {
        clearProgressTimer()
        loading.value = false
        progress.value = 0
        progressStatus.value = undefined
        messages.value = []
        stage.value = 'input'
        previewComponents.value = []
        componentStates.value = []
    }

    const handleCancel = () => {
        if (stage.value === 'preview') {
            stage.value = 'input'
            previewComponents.value = []
            componentStates.value = []
        } else {
            panelOpen.value = false
        }
    }

    // 消息卡片：打开详细预览（AIPreview 二级弹窗，面板常驻）
    const previewSourceMessage = ref(null)
    const openMessagePreview = (message) => {
        previewSourceMessage.value = message
        previewComponents.value = message.components || []
        componentStates.value = message.componentStates || []
        showDetailedPreview.value = true
    }

    // 消息卡片：直接插入画布（与确认入库一致：入 store + 快照）
    const insertMessageComponents = (message) => {
        const components = message.components || []
        if (!components.length) return

        components.forEach((component) => {
            store.addComponent({
                component,
                index: store.componentData.length,
            })
        })

        store.recordSnapshot()
        message.inserted = true
        ElMessage.success(`已添加 ${components.length} 个组件到画布`)
    }

    const generate = async () => {
        if (!userInput.value.trim()) {
            ElMessage.warning('请输入需求描述')
            return
        }

        messages.value.push({
            id: ++messageSeq,
            role: 'user',
            status: 'success',
            text: userInput.value.trim(),
        })
        // reactive 包裹：入列后直接改引用需保持响应性（深层代理的变更触发）
        const aiMessage = reactive({
            id: ++messageSeq,
            role: 'ai',
            status: 'pending',
            text: '',
            components: [],
            componentStates: [],
        })
        messages.value.push(aiMessage)

        loading.value = true
        clearProgressTimer()
        progress.value = 20
        progressStatus.value = undefined
        retryCount.value = 0

        try {
            const canvasInfo = buildCanvasContext(store.canvasStyleData, store.componentData)
            const enhancedPrompt = buildEnhancedPrompt(userInput.value, canvasInfo)

            progress.value = 40

            const rawComponents = await fetchGeneratedComponents(enhancedPrompt, {
                onRetry: (attempt) => {
                    retryCount.value = attempt
                },
            })

            progress.value = 60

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

            // 验证组件与现有组件的冲突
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
            aiMessage.status = 'success'
            aiMessage.text = `已生成 ${validComponents.length} 个组件，可在卡片中预览或插入画布`
            aiMessage.components = validComponents
            aiMessage.componentStates = validationResults
        } catch (error) {
            console.error('AI 生成失败:', error)
            progressStatus.value = 'exception'
            aiMessage.status = 'failed'
            aiMessage.text = '生成失败：' + error.message
            ElMessage.error('生成失败：' + error.message)
        } finally {
            progressTimer = setTimeout(() => {
                progressTimer = null
                loading.value = false
                progress.value = 0
            }, 800)
        }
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
            if (previewSourceMessage.value) {
                previewSourceMessage.value.inserted = true
                previewSourceMessage.value = null
            }
            previewComponents.value = []
            componentStates.value = []
            showDetailedPreview.value = false
        } finally {
            isConfirming.value = false
        }
    }

    return {
        store,
        panelOpen,
        messages,
        phase,
        userInput,
        loading,
        progress,
        progressStatus,
        retryCount,
        stage,
        previewComponents,
        componentStates,
        showDetailedPreview,
        isConfirming,
        openPanel,
        togglePanel,
        closePanel,
        clearMessages,
        openMessagePreview,
        insertMessageComponents,
        handleCancel,
        generate,
        confirmInsertDetailed,
    }
}
