import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
    buildCanvasContext,
    calculateAvailableSpace,
    buildEnhancedPrompt,
    normalizeComponent,
    fetchGeneratedComponents,
} from '../aiGeneration'

vi.mock('@/utils/generateID', () => ({
    default: vi.fn(() => 'generated-id'),
}))

const makeCanvas = (width = 1920, height = 1080) => ({ width, height })

describe('aiGeneration', () => {
    describe('buildCanvasContext', () => {
        it('空画布：existingCount=0、可用空间约 100%、无地图组件', () => {
            const info = buildCanvasContext(makeCanvas(), [])
            expect(info.width).toBe(1920)
            expect(info.height).toBe(1080)
            expect(info.existingCount).toBe(0)
            expect(info.availableSpace).toBe('约 100.0%')
            expect(info.hasMapComponent).toBe(false)
        })

        it('已有地图组件时 hasMapComponent 为 true', () => {
            const components = [
                { component: 'VMap', style: { width: 400, height: 300 } },
            ]
            const info = buildCanvasContext(makeCanvas(), components)
            expect(info.hasMapComponent).toBe(true)
            expect(info.existingCount).toBe(1)
        })
    })

    describe('calculateAvailableSpace', () => {
        it('无组件时返回约 100.0%', () => {
            expect(calculateAvailableSpace([], makeCanvas(1000, 1000))).toBe('约 100.0%')
        })

        it('按面积扣减已占空间', () => {
            const components = [{ style: { width: 500, height: 400 } }]
            expect(calculateAvailableSpace(components, makeCanvas(1000, 1000))).toBe('约 80.0%')
        })

        it('缺失尺寸时按默认 200x150 估算', () => {
            const components = [{ style: {} }]
            expect(calculateAvailableSpace(components, makeCanvas(1000, 1000))).toBe('约 97.0%')
        })
    })

    describe('buildEnhancedPrompt', () => {
        it('无地图组件：不含地图重叠约束行', () => {
            const prompt = buildEnhancedPrompt('做一个标题', {
                width: 1920,
                height: 1080,
                existingCount: 3,
                availableSpace: '约 80.0%',
                hasMapComponent: false,
            })
            expect(prompt).toContain('做一个标题')
            expect(prompt).toContain('画布尺寸: 1920 x 1080px')
            expect(prompt).toContain('已有组件数: 3')
            expect(prompt).toContain('可用空间估算: 约 80.0%')
            expect(prompt).toContain('left+width <= 1920')
            expect(prompt).not.toContain('避免与地图重叠')
        })

        it('已有地图组件：包含地图重叠约束与 GIS 指引', () => {
            const prompt = buildEnhancedPrompt('需求', {
                width: 1000,
                height: 500,
                existingCount: 1,
                availableSpace: '约 90.0%',
                hasMapComponent: true,
            })
            expect(prompt).toContain('当前已有地图组件，新组件应避免与地图重叠')
            expect(prompt).toContain('VMap, VHeatmap, VFlowMap, VAdminMap')
        })
    })

    describe('normalizeComponent', () => {
        it('补全全部默认字段', () => {
            const comp = normalizeComponent({ component: 'v-text', style: { width: 100 } })
            expect(comp.id).toBe('generated-id')
            expect(comp.animations).toEqual([])
            expect(comp.events).toEqual({})
            expect(comp.groupStyle).toEqual({})
            expect(comp.isLock).toBe(false)
            expect(comp.isHide).toBe(false)
            expect(comp.collapseName).toBe('style')
            expect(comp.style).toEqual({ rotate: 0, opacity: 1, width: 100 })
        })

        it('events 为数组时归一为空对象', () => {
            const comp = normalizeComponent({ events: ['click'], style: {} })
            expect(comp.events).toEqual({})
        })

        it('linkage 为空时填默认结构', () => {
            const comp = normalizeComponent({ linkage: {}, style: {} })
            expect(comp.linkage).toEqual({
                duration: 0,
                data: [{
                    id: '',
                    label: '',
                    event: '',
                    style: [{ key: '', value: '' }],
                }],
            })
        })

        it('已有 linkage 与 isLock=true 时保留原值', () => {
            const linkage = { duration: 5, data: [] }
            const comp = normalizeComponent({ linkage, isLock: true, style: { rotate: 45 } })
            expect(comp.linkage).toBe(linkage)
            expect(comp.isLock).toBe(true)
            expect(comp.style.rotate).toBe(45)
        })

        it('不可变：不修改传入对象、不就地改写引用字段', () => {
            const input = { component: 'v-text', style: { width: 100 } }
            const before = JSON.stringify(input)
            const comp = normalizeComponent(input)
            expect(JSON.stringify(input)).toBe(before)
            expect(input).not.toBe(comp)
            expect(input.id).toBeUndefined()
            expect(Object.keys(input)).toEqual(['component', 'style'])
        })
    })

    describe('fetchGeneratedComponents', () => {
        beforeEach(() => {
            vi.useFakeTimers()
        })
        afterEach(() => {
            vi.useRealTimers()
            vi.unstubAllGlobals()
        })

        const okResponse = data => ({
            ok: true,
            json: async () => ({ success: true, data }),
        })

        it('首次成功：只请求 1 次，不触发 onRetry', async () => {
            const fetchMock = vi.fn().mockResolvedValue(okResponse([{ component: 'v-text' }]))
            vi.stubGlobal('fetch', fetchMock)
            const onRetry = vi.fn()
            const data = await fetchGeneratedComponents('p', { onRetry })
            expect(data).toEqual([{ component: 'v-text' }])
            expect(fetchMock).toHaveBeenCalledTimes(1)
            expect(onRetry).not.toHaveBeenCalled()
        })

        it('第 2 次成功：onRetry 在退避等待之前触发，重试文案与计数正确', async () => {
            const events = []
            const fetchMock = vi.fn()
            .mockImplementationOnce(async () => {
                events.push('fetch-1')
                return { ok: false, status: 500, text: async () => 'boom' }
            })
            .mockImplementationOnce(async () => {
                events.push('fetch-2')
                return okResponse([{ component: 'v-text' }])
            })
            vi.stubGlobal('fetch', fetchMock)
            const onRetry = vi.fn(attempt => events.push(`retry-${attempt}`))

            const promise = fetchGeneratedComponents('p', { onRetry })
            // 先冲刷微任务让第 1 次 fetch 完成进入退避等待；
            // 在退避时钟推进之前锁定时序：onRetry 必须先于 sleep 触发
            await vi.advanceTimersByTimeAsync(0)
            expect(events).toEqual(['fetch-1', 'retry-1'])
            await vi.advanceTimersByTimeAsync(1000)
            const data = await promise

            expect(data).toEqual([{ component: 'v-text' }])
            expect(fetchMock).toHaveBeenCalledTimes(2)
            expect(events).toEqual(['fetch-1', 'retry-1', 'fetch-2'])
        })

        it('3 次全部失败：抛出最后一次的错误', async () => {
            const fetchMock = vi.fn().mockResolvedValue({
                ok: false,
                status: 500,
                text: async () => 'boom',
            })
            vi.stubGlobal('fetch', fetchMock)
            const promise = fetchGeneratedComponents('p', {})
            const expectation = expect(promise).rejects.toThrow('请求失败 (500): boom')
            await vi.advanceTimersByTimeAsync(3000)
            await expectation
            expect(fetchMock).toHaveBeenCalledTimes(3)
        })

        it('响应非 ok 时抛出带状态码与响应体的错误', async () => {
            const fetchMock = vi.fn().mockResolvedValue({
                ok: false,
                status: 418,
                text: async () => 'teapot',
            })
            vi.stubGlobal('fetch', fetchMock)
            await expect(fetchGeneratedComponents('p', { maxRetries: 0 }))
            .rejects.toThrow('请求失败 (418): teapot')
            expect(fetchMock).toHaveBeenCalledTimes(1)
        })

        it('success=false 或数据为空时视为失败', async () => {
            const fetchMock = vi.fn()
            .mockResolvedValueOnce({ ok: true, json: async () => ({ success: false, error: '生成失败' }) })
            .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, data: [] }) })
            vi.stubGlobal('fetch', fetchMock)
            const promise = fetchGeneratedComponents('p', { maxRetries: 1 })
            const expectation = expect(promise).rejects.toThrow('AI 返回数据为空或格式错误')
            await vi.advanceTimersByTimeAsync(1000)
            await expectation
        })
    })
})
