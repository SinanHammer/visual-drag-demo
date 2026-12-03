import {
    isRetryableError,
    retryWithBackoff,
} from '../src/utils/apiRetry.js'

let attempts = 0
const value = await retryWithBackoff(
    async () => {
        attempts += 1
        if (attempts < 3) {
            const error = new Error('temporary network failure')
            error.statusCode = 503
            throw error
        }
        return 'ok'
    },
    {
        maxRetries: 3,
        initialDelayMs: 0,
        maxDelayMs: 0,
    },
)

if (value !== 'ok' || attempts !== 3) {
    throw new Error(`retry success path failed: value=${value}, attempts=${attempts}`)
}

if (isRetryableError(new Error('bad request'), 400)) {
    throw new Error('client errors must not be retried')
}

console.log(`RETRY_SMOKE_OK attempts=${attempts}`)
