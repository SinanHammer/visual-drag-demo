class RAFScheduler {
    constructor() {
        this.rafId = null
        this.pendingTasks = new Map()
        this.isRunning = false
    }

    schedule(taskId, task) {
        this.pendingTasks.set(taskId, task)

        if (!this.isRunning) {
            this.isRunning = true
            this.rafId = requestAnimationFrame((timestamp) => {
                this.executeTasks(timestamp)
            })
        }
    }

    cancel(taskId) {
        this.pendingTasks.delete(taskId)

        if (this.pendingTasks.size === 0 && this.isRunning) {
            this.cancelAll()
        }
    }

    cancelAll() {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId)
            this.rafId = null
        }
        this.pendingTasks.clear()
        this.isRunning = false
    }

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

    scheduleIdle(task) {
        if ('requestIdleCallback' in window) {
            return requestIdleCallback(task, { timeout: 100 })
        } else {
            return setTimeout(task, 1)
        }
    }

    cancelIdle(handle) {
        if ('cancelIdleCallback' in window) {
            cancelIdleCallback(handle)
        } else {
            clearTimeout(handle)
        }
    }
}

export default new RAFScheduler()
