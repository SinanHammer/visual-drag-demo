<template>
    <div class="ai-generator">
        <el-button
            type="primary"
            @click="openDialog"
            size="small"
        >
            🤖 AI 辅助生成
        </el-button>

        <el-dialog
            v-model="dialogVisible"
            title="🤖 AI 辅助生成大屏"
            width="600px"
            :close-on-click-modal="false"
        >
            <div class="ai-content">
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

                <div v-if="loading" class="loading">
                    <el-progress :percentage="progress" :status="progressStatus" />
                    <p class="loading-text">{{ loadingText }}</p>
                </div>
            </div>

            <template #footer>
                <span class="dialog-footer">
                    <el-button @click="dialogVisible = false">取消</el-button>
                    <el-button
                        type="primary"
                        @click="generate"
                        :loading="loading"
                    >
                        ✨ 立即生成
                    </el-button>
                </span>
            </template>
        </el-dialog>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useMainStore } from '@/store'
import generateID from '@/utils/generateID'

const store = useMainStore()

const dialogVisible = ref(false)
const userInput = ref('')
const loading = ref(false)
const progress = ref(0)
const progressStatus = ref(undefined)
const loadingText = ref('')

const openDialog = () => {
    dialogVisible.value = true
    userInput.value = ''
    loading.value = false
    progress.value = 0
    progressStatus.value = undefined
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

const generate = async () => {
    if (!userInput.value.trim()) {
        ElMessage.warning('请输入需求描述')
        return
    }

    loading.value = true
    progress.value = 20
    loadingText.value = '正在调用 AI 服务...'

    try {
        const canvasInfo = buildCanvasContext()
        const enhancedPrompt = buildEnhancedPrompt(userInput.value, canvasInfo)

        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                prompt: enhancedPrompt,
                canvasContext: canvasInfo
            })
        })

        progress.value = 60
        loadingText.value = 'AI 正在生成配置...'

        if (!response.ok) {
            const errorText = await response.text()
            throw new Error(`请求失败 (${response.status}): ${errorText}`)
        }

        const result = await response.json()

        progress.value = 80
        loadingText.value = '正在添加到画布...'

        if (result.success) {
            result.data.forEach((component) => {
                component.id = generateID()
                
                component.animations = component.animations || []
                component.events = component.events || {}
                if (Array.isArray(component.events)) {
                    component.events = {}
                }
                component.groupStyle = component.groupStyle || {}
                component.isLock = component.isLock === undefined ? false : component.isLock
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

                store.addComponent({
                    component,
                    index: store.componentData.length
                })

                store.recordSnapshot()
            })

            progress.value = 100
            progressStatus.value = 'success'
            
            ElMessage.success(`生成成功！已添加 ${result.data.length} 个组件`)
            
            setTimeout(() => {
                dialogVisible.value = false
            }, 1000)
        } else {
            throw new Error(result.error)
        }

    } catch (error) {
        console.error('AI 生成失败:', error)
        progressStatus.value = 'exception'
        ElMessage.error('生成失败：' + error.message)
    } finally {
        setTimeout(() => {
            loading.value = false
            progress.value = 0
        }, 1000)
    }
}
</script>

<style lang="scss" scoped>
.ai-generator {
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
        }
    }
}
</style>
