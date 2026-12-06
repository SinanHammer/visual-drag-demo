// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { watchEffect } from 'vue'

vi.mock('element-plus', () => ({
    ElMessage: { warning: vi.fn(), error: vi.fn(), success: vi.fn() },
}))

vi.mock('@/schemas/component.schema', () => ({
    validateComponent: vi.fn(() => ({ valid: true, errors: [] })),
    validateAndClamp: vi.fn(() => ({ style: {} })),
}))

vi.mock('@/utils/componentValidator', () => ({
    validateComponentsAgainstExisting: vi.fn((components) =>
        components.map((component) => ({ component, isValid: true, errors: [] })),
    ),
    validateRequiredFields: vi.fn(() => []),
}))

vi.mock('@/utils/aiGeneration', () => ({
    buildCanvasContext: vi.fn(() => ({})),
    buildEnhancedPrompt: vi.fn(() => 'enhanced-prompt'),
    normalizeComponent: vi.fn((c) => c),
    fetchGeneratedComponents: vi.fn(),
}))

import { useAIGenerator } from '@/composables/useAIGenerator'
import { useMainStore } from '@/store'
import {
    buildCanvasContext,
    fetchGeneratedComponents,
} from '@/utils/aiGeneration'
import { ElMessage } from 'element-plus'

const makeComponent = (text) => ({
    component: 'v-text',
    text,
    style: { width: 100, height: 60, left: 0, top: 0 },
})

let store
let gen

beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    store = useMainStore()
    gen = useAIGenerator()
    buildCanvasContext.mockImplementation(() => ({}))
    fetchGeneratedComponents.mockResolvedValue([])
})

const deferFetch = () => {
    let resolveFetch
    let rejectFetch
    fetchGeneratedComponents.mockImplementation(
        () => new Promise((resolve, reject) => {
            resolveFetch = resolve
            rejectFetch = reject
        }),
    )
    return {
        resolve: (value) => resolveFetch(value),
        reject: (error) => rejectFetch(error),
    }
}

describe('AI 面板基础状态', () => {
    it('初始状态：面板关闭、消息为空、phase 为 idle', () => {
        expect(gen.panelOpen.value).toBe(false)
        expect(gen.messages.value).toEqual([])
        expect(gen.phase.value).toBe('idle')
    })

    it('openPanel 只开面板，不重置消息历史', () => {
        gen.messages.value.push({ role: 'user', text: '历史消息' })
        gen.handleCancel()
        expect(gen.panelOpen.value).toBe(false)

        gen.openPanel()
        expect(gen.panelOpen.value).toBe(true)
        expect(gen.messages.value).toHaveLength(1)
        expect(gen.messages.value[0].text).toBe('历史消息')
    })
})

describe('phase 派生（stage + progress）', () => {
    it('生成请求阶段映射', () => {
        gen.loading.value = true
        gen.progress.value = 20
        expect(gen.phase.value).toBe('analyzing')

        gen.progress.value = 40
        expect(gen.phase.value).toBe('generating')

        gen.progress.value = 70
        expect(gen.phase.value).toBe('validating')
    })

    it('完成态映射：管线通过进入预览即完成', () => {
        gen.stage.value = 'preview'
        gen.progress.value = 100
        gen.loading.value = true
        expect(gen.phase.value).toBe('done')
    })

    it('失败态映射：progressStatus exception 优先', () => {
        gen.progressStatus.value = 'exception'
        gen.loading.value = true
        gen.progress.value = 40
        expect(gen.phase.value).toBe('failed')
    })

    it('空闲态映射', () => {
        gen.loading.value = false
        gen.stage.value = 'input'
        expect(gen.phase.value).toBe('idle')
    })
})

describe('生成流程与消息流', () => {
    it('空输入：不追加消息并提示警告', async () => {
        gen.userInput.value = '   '
        await gen.generate()
        expect(ElMessage.warning).toHaveBeenCalled()
        expect(gen.messages.value).toHaveLength(0)
    })

    it('生成成功时间线：生成中 → 完成，消息追加用户与 AI 消息', async () => {
        gen.openPanel()
        gen.userInput.value = '做一个登录表单'

        const deferred = deferFetch()

        const generating = gen.generate()
        expect(gen.phase.value).toBe('generating')
        expect(gen.messages.value[0]).toMatchObject({ role: 'user', text: '做一个登录表单' })

        deferred.resolve([makeComponent('账号输入框')])
        await generating

        expect(gen.stage.value).toBe('preview')
        expect(gen.phase.value).toBe('done')
        expect(gen.panelOpen.value).toBe(true)
        expect(gen.messages.value).toHaveLength(2)
        const aiMessage = gen.messages.value[1]
        expect(aiMessage.role).toBe('ai')
        expect(aiMessage.status).toBe('success')
        expect(aiMessage.components).toHaveLength(1)
        expect(aiMessage.componentStates).toHaveLength(1)
        expect(typeof aiMessage.text).toBe('string')
        expect(aiMessage.text.length).toBeGreaterThan(0)
    })

    it('AI 消息状态变更是响应式的（渲染层可感知 pending → success）', async () => {
        gen.openPanel()
        gen.userInput.value = '做一个按钮'
        fetchGeneratedComponents.mockResolvedValue([makeComponent('按钮')])

        const observed = []
        const stop = watchEffect(() => {
            observed.push(gen.messages.value.map(m => m.status).join(','))
        })

        await gen.generate()
        await Promise.resolve()

        expect(observed.some(s => s.includes('pending'))).toBe(true)
        expect(observed[observed.length - 1]).toBe('success,success')
        stop()
    })

    it('生成失败：phase 进入 failed，AI 消息为失败态', async () => {
        gen.openPanel()
        gen.userInput.value = '做一个按钮'
        const deferred = deferFetch()

        const generating = gen.generate()
        deferred.reject(new Error('网络错误'))
        await generating

        expect(gen.phase.value).toBe('failed')
        expect(gen.messages.value[1]).toMatchObject({
            role: 'ai',
            status: 'failed',
        })
        expect(gen.messages.value[1].text).toContain('生成失败')
        expect(gen.stage.value).toBe('input')
    })

    it('新一轮生成在既有消息流上追加', async () => {
        gen.openPanel()
        gen.userInput.value = '第一轮'
        await gen.generate()

        gen.stage.value = 'input'
        gen.userInput.value = '第二轮'
        await gen.generate()

        expect(gen.messages.value).toHaveLength(4)
        expect(gen.messages.value[2]).toMatchObject({ role: 'user', text: '第二轮' })
    })

    it('生成中取消：面板关闭，后台完成后结果仍写入消息流', async () => {
        gen.openPanel()
        gen.userInput.value = '做一个卡片'
        const deferred = deferFetch()

        const generating = gen.generate()
        gen.handleCancel()
        expect(gen.panelOpen.value).toBe(false)
        expect(gen.loading.value).toBe(true)

        deferred.resolve([makeComponent('卡片')])
        await generating

        expect(gen.panelOpen.value).toBe(false)
        const aiMessage = gen.messages.value[1]
        expect(aiMessage.status).toBe('success')
        expect(aiMessage.components).toHaveLength(1)
    })

    it('预览阶段取消：回到输入阶段且面板保持打开', async () => {
        gen.openPanel()
        gen.userInput.value = '做一个按钮'
        fetchGeneratedComponents.mockResolvedValue([makeComponent('按钮')])
        await gen.generate()
        expect(gen.stage.value).toBe('preview')

        gen.handleCancel()
        expect(gen.stage.value).toBe('input')
        expect(gen.panelOpen.value).toBe(true)
        expect(gen.previewComponents.value).toHaveLength(0)
    })
})

describe('清空与插入入库', () => {
    const prepareSuccess = async () => {
        gen.openPanel()
        gen.userInput.value = '做一个表单'
        fetchGeneratedComponents.mockResolvedValue([
            makeComponent('输入框'),
            makeComponent('按钮'),
        ])
        await gen.generate()
    }

    it('clearMessages：只清消息流并回到输入阶段，面板保持打开', async () => {
        await prepareSuccess()
        gen.clearMessages()
        expect(gen.messages.value).toHaveLength(0)
        expect(gen.stage.value).toBe('input')
        expect(gen.panelOpen.value).toBe(true)
    })

    it('confirmInsertDetailed：入库、关预览弹窗、面板常驻', async () => {
        const before = store.componentData.length
        await prepareSuccess()
        gen.showDetailedPreview.value = true

        await gen.confirmInsertDetailed()

        expect(store.componentData.length).toBe(before + 2)
        expect(store.recordSnapshot).toBeTruthy()
        expect(gen.showDetailedPreview.value).toBe(false)
        expect(gen.panelOpen.value).toBe(true)
        expect(gen.isConfirming.value).toBe(false)
    })

    it('openMessagePreview：写入预览状态并打开详细预览弹窗', async () => {
        await prepareSuccess()
        expect(gen.showDetailedPreview.value).toBe(false)

        gen.openMessagePreview(gen.messages.value[1])

        expect(gen.previewComponents.value).toHaveLength(2)
        expect(gen.componentStates.value).toHaveLength(2)
        expect(gen.showDetailedPreview.value).toBe(true)
    })

    it('openMessagePreview 后经 confirmInsertDetailed 入库：消息标记已插入、面板常驻', async () => {
        const before = store.componentData.length
        await prepareSuccess()

        gen.openMessagePreview(gen.messages.value[1])
        await gen.confirmInsertDetailed()

        expect(store.componentData.length).toBe(before + 2)
        expect(gen.messages.value[1].inserted).toBe(true)
        expect(gen.showDetailedPreview.value).toBe(false)
        expect(gen.panelOpen.value).toBe(true)
    })

    it('insertMessageComponents：入库 + 快照 + 标记已插入 + 面板保持打开', async () => {
        const before = store.componentData.length
        await prepareSuccess()

        gen.insertMessageComponents(gen.messages.value[1])

        expect(store.componentData.length).toBe(before + 2)
        expect(gen.messages.value[1].inserted).toBe(true)
        expect(ElMessage.success).toHaveBeenCalled()
        expect(gen.panelOpen.value).toBe(true)
        expect(gen.showDetailedPreview.value).toBe(false)
    })

    it('insertMessageComponents：N 个组件入库只在撤销栈增加一条快照', async () => {
        await prepareSuccess()
        const before = store.undoStack.length

        gen.insertMessageComponents(gen.messages.value[1])

        expect(store.undoStack).toHaveLength(before + 1)
    })

    it('confirmInsertDetailed：N 个组件入库只在撤销栈增加一条快照', async () => {
        await prepareSuccess()
        gen.showDetailedPreview.value = true
        const before = store.undoStack.length

        await gen.confirmInsertDetailed()

        expect(store.undoStack).toHaveLength(before + 1)
    })
})
