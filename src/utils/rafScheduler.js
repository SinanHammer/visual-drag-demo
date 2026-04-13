/**
 * RAF 调度器 - 使用 requestAnimationFrame 调度任务的类
 * 通过 RAF 进行任务调度，减少重绘和回流，提高性能
 */
class RAFScheduler {
    constructor() {
        this.rafId = null                    // 当前 RAF 请求的 ID
        this.pendingTasks = new Map()       // 待执行的任务 Map
        this.isRunning = false               // 是否正在运行
    }

    /**
     * 调度一个任务 - 在下一次 RAF 时执行
     * @param taskId - 任务唯一标识符
     * @param task - 要执行的任务函数
     */
    schedule(taskId, task) {
        this.pendingTasks.set(taskId, task)

        if (!this.isRunning) {
            this.isRunning = true
            this.rafId = requestAnimationFrame((timestamp) => {
                this.executeTasks(timestamp)
            })
        }
    }

    /**
     * 取消指定任务
     * @param taskId - 要取消的任务 ID
     */
    cancel(taskId) {
        this.pendingTasks.delete(taskId)

        if (this.pendingTasks.size === 0 && this.isRunning) {
            this.cancelAll()
        }
    }

    /**
     * 取消所有任务
     */
    cancelAll() {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId)
            this.rafId = null
        }
        this.pendingTasks.clear()
        this.isRunning = false
    }

    /**
     * 执行所有待处理的任务
     * @param timestamp - RAF 时间戳
     */
    executeTasks(timestamp) {
        this.isRunning = false
        this.rafId = null

        const tasks = Array.from(this.pendingTasks.values())
        this.pendingTasks.clear()

        tasks.forEach(task => {
            try {
                task(timestamp)
            } catch (error) {
                console.error('RAF task execution error:', error)
            }
        })
    }

    /**
     * 在浏览器空闲时调度任务（使用 requestIdleCallback）
     * @param task - 要执行的任务
     * @returns 任务句柄（用于取消）
     */
    scheduleIdle(task) {
        if ('requestIdleCallback' in window) {
            return requestIdleCallback(task, { timeout: 100 })
        } else {
            return setTimeout(task, 1)
        }
    }

    /**
     * 取消空闲时任务
     * @param handle - scheduleIdle 返回的句柄
     */
    cancelIdle(handle) {
        if ('cancelIdleCallback' in window) {
            cancelIdleCallback(handle)
        } else {
            clearTimeout(handle)
        }
    }
}

export default new RAFScheduler()