/**
 * API Retry Utilities
 * 
 * Provides resilient retry logic with exponential backoff
 * Handles transient failures and improves reliability
 */

/**
 * Determines if an error is retryable based on type
 * @param {Error} error - Error object
 * @param {Number} statusCode - HTTP status code (if applicable)
 * @returns {Boolean} True if error should be retried
 */
export const isRetryableError = (error, statusCode) => {
    // Network errors
    if (error.message.includes('Network')) return true
    if (error.message.includes('timeout')) return true
    if (error.message.includes('ECONNRESET')) return true
    if (error.message.includes('ETIMEDOUT')) return true
    if (error.message.includes('ENOTFOUND')) return true
    if (error.message.includes('ECONNREFUSED')) return true

    // Server errors (5xx)
    if (statusCode >= 500) return true

    // Rate limiting
    if (statusCode === 429) return true

    // Temporary unavailable
    if (statusCode === 503) return true
    if (statusCode === 504) return true

    // Don't retry client errors (4xx except 429 and 503)
    if (statusCode >= 400 && statusCode < 500) return false

    return false
}

/**
 * Retries a function with exponential backoff
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Configuration options
 * @param {Number} options.maxRetries - Maximum number of retry attempts (default: 3)
 * @param {Number} options.initialDelayMs - Initial delay in milliseconds (default: 1000)
 * @param {Number} options.maxDelayMs - Maximum delay cap in milliseconds (default: 10000)
 * @param {Number} options.backoffMultiplier - Exponential backoff multiplier (default: 2)
 * @param {Function} options.shouldRetry - Custom retry decision function
 * @param {Function} options.onRetry - Callback function called on each retry
 * @returns {Promise} Result of successful function execution
 * @throws {Error} Last error if all retries fail
 */
export const retryWithBackoff = async (
    fn,
    {
        maxRetries = 3,
        initialDelayMs = 1000,
        maxDelayMs = 10000,
        backoffMultiplier = 2,
        shouldRetry = (error) => true,
        onRetry = null,
    } = {},
) => {
    let lastError

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await fn()
        } catch (error) {
            lastError = error

            // If this was the last attempt, throw immediately
            if (attempt === maxRetries - 1) {
                throw error
            }

            // Check if we should retry
            if (!shouldRetry(error, attempt)) {
                throw error
            }

            // Calculate backoff delay
            const delayMs = Math.min(
                initialDelayMs * Math.pow(backoffMultiplier, attempt),
                maxDelayMs,
            )

            // Add jitter to prevent thundering herd
            const jitter = Math.random() * delayMs * 0.1
            const totalDelayMs = delayMs + jitter

            // Log retry attempt
            const attemptNum = attempt + 1
            console.log(
                `🔄 Retry attempt ${attemptNum}/${maxRetries} after ${Math.round(totalDelayMs)}ms`,
                `(Reason: ${error.message})`,
            )

            // Invoke callback if provided
            if (onRetry) {
                onRetry({ attempt: attemptNum, maxRetries, delayMs: totalDelayMs, error })
            }

            // Wait before retrying
            await new Promise(resolve => setTimeout(resolve, totalDelayMs))
        }
    }

    throw lastError
}

/**
 * Convenience wrapper for HTTP fetch with retry
 * @param {String} url - URL to fetch
 * @param {Object} options - Fetch options and retry configuration
 * @returns {Promise<Response>} Fetch response
 */
export const fetchWithRetry = async (url, options = {}) => {
    const {
        maxRetries = 3,
        initialDelayMs = 1000,
        maxDelayMs = 10000,
        ...fetchOptions
    } = options

    return retryWithBackoff(
        async () => {
            const response = await fetch(url, fetchOptions)

            // Check for HTTP errors
            if (!response.ok) {
                const error = new Error(`HTTP ${response.status}: ${response.statusText}`)
                error.statusCode = response.status
                error.response = response

                if (!isRetryableError(error, response.status)) {
                    throw error
                }

                throw error
            }

            return response
        },
        {
            maxRetries,
            initialDelayMs,
            maxDelayMs,
            shouldRetry: (error) => isRetryableError(error, error.statusCode),
        },
    )
}

/**
 * Retries a function with a fixed delay (simpler alternative to exponential backoff)
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Configuration options
 * @param {Number} options.maxRetries - Maximum number of retry attempts
 * @param {Number} options.delayMs - Fixed delay between retries
 * @returns {Promise} Result of successful function execution
 */
export const retryWithFixedDelay = async (
    fn,
    {
        maxRetries = 3,
        delayMs = 1000,
    } = {},
) => {
    let lastError

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await fn()
        } catch (error) {
            lastError = error

            if (attempt < maxRetries - 1) {
                console.log(`⏳ Retrying in ${delayMs}ms (attempt ${attempt + 1}/${maxRetries})`)
                await new Promise(resolve => setTimeout(resolve, delayMs))
            }
        }
    }

    throw lastError
}

/**
 * Creates a retry strategy factory for common scenarios
 * @returns {Object} Object with preset retry strategies
 */
export const retryStrategies = {
    // Conservative: fewer retries, shorter delays
    conservative: {
        maxRetries: 2,
        initialDelayMs: 500,
        maxDelayMs: 2000,
        backoffMultiplier: 2,
    },

    // Balanced: moderate retries and delays
    balanced: {
        maxRetries: 3,
        initialDelayMs: 1000,
        maxDelayMs: 10000,
        backoffMultiplier: 2,
    },

    // Aggressive: many retries, long delays
    aggressive: {
        maxRetries: 5,
        initialDelayMs: 1000,
        maxDelayMs: 30000,
        backoffMultiplier: 2.5,
    },

    // Network heavy: optimized for network errors
    networkHeavy: {
        maxRetries: 4,
        initialDelayMs: 2000,
        maxDelayMs: 20000,
        backoffMultiplier: 2,
        shouldRetry: (error) => isRetryableError(error),
    },
}
