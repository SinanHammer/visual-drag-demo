import { describe, it, expect, vi } from 'vitest'
import { isRetryableError, retryWithBackoff } from '../apiRetry'

describe('apiRetry', () => {
    describe('isRetryableError', () => {
        it('网络类错误可重试', () => {
            expect(isRetryableError(new Error('Network error'))).toBe(true)
            expect(isRetryableError(new Error('request timeout'))).toBe(true)
            expect(isRetryableError(new Error('ECONNREFUSED'))).toBe(true)
        })

        it('5xx 与 429 可重试', () => {
            expect(isRetryableError(new Error('x'), 500)).toBe(true)
            expect(isRetryableError(new Error('x'), 429)).toBe(true)
        })

        it('404 等客户端错误不可重试', () => {
            expect(isRetryableError(new Error('x'), 404)).toBe(false)
            expect(isRetryableError(new Error('x'), 400)).toBe(false)
        })
    })

    describe('retryWithBackoff', () => {
        it('前两次抛错第三次成功：返回成功值，onRetry 调 2 次', async () => {
            let calls = 0
            const fn = vi.fn(async () => {
                calls++
                if (calls < 3) throw new Error('flaky')
                return 'ok'
            })
            const onRetry = vi.fn()
            const result = await retryWithBackoff(fn, {
                maxRetries: 3,
                initialDelayMs: 1,
                onRetry,
            })
            expect(result).toBe('ok')
            expect(fn).toHaveBeenCalledTimes(3)
            expect(onRetry).toHaveBeenCalledTimes(2)
            expect(onRetry.mock.calls[0][0].attempt).toBe(1)
        })

        it('重试耗尽：抛出最后一次的错误对象', async () => {
            const lastError = new Error('always fails')
            const fn = vi.fn(async () => {
                throw lastError
            })
            await expect(retryWithBackoff(fn, { maxRetries: 2, initialDelayMs: 1 }))
            .rejects.toBe(lastError)
            expect(fn).toHaveBeenCalledTimes(2)
        })

        it('shouldRetry 返回 false：立即抛错，onRetry 未被调用', async () => {
            const fn = vi.fn(async () => {
                throw new Error('fatal')
            })
            const onRetry = vi.fn()
            await expect(retryWithBackoff(fn, {
                maxRetries: 3,
                initialDelayMs: 1,
                shouldRetry: () => false,
                onRetry,
            })).rejects.toThrow('fatal')
            expect(fn).toHaveBeenCalledTimes(1)
            expect(onRetry).not.toHaveBeenCalled()
        })
    })
})
