// @ts-nocheck
let frameCount = 0                    // 帧计数器
let lastTime = performance.now()      // 上次记录的时间戳
let fpsHistory = []                   // FPS 历史记录（最多 60 条）

/**
 * FPS 测量函数 - 测量当前帧率
 * 每秒更新一次 FPS 数据，并在控制台输出
 */
const measureFPS = () => {
    frameCount++
    const now = performance.now()

    if (now - lastTime >= 1000) {
        const fps = Math.round(frameCount * 1000 / (now - lastTime))
        fpsHistory.push(fps)

        // 保持最多 60 条历史记录
        if (fpsHistory.length > 60) {
            fpsHistory.shift()
        }

        const avgFPS = Math.round(fpsHistory.reduce((a, b) => a + b, 0) / fpsHistory.length)
        const minFPS = Math.min(...fpsHistory)
        const maxFPS = Math.max(...fpsHistory)

        // 根据 FPS 值用不同颜色输出到控制台
        console.log(
            `%c[FPS Monitor] Current: ${fps}fps | Avg: ${avgFPS}fps | Min: ${minFPS}fps | Max: ${maxFPS}fps`,
            fps >= 50 ? 'color: green; font-weight: bold;' :
                fps >= 30 ? 'color: orange; font-weight: bold;' :
                    'color: red; font-weight: bold;',
        )

        frameCount = 0
        lastTime = now
    }

    requestAnimationFrame(measureFPS)
}

/**
 * 启动 FPS 监控
 */
export function startFPSMonitor() {
    console.log('%c[FPS Monitor] Started - Performance monitoring active', 'color: blue; font-size: 14px;')
    measureFPS()
}

/**
 * 停止 FPS 监控
 */
export function stopFPSMonitor() {
    console.log('%c[FPS Monitor] Stopped', 'color: gray;')
}

/**
 * 获取 FPS 统计数据
 * @returns {current, average, min, max, samples} 或 null
 */
export function getFPSStats() {
    if (fpsHistory.length === 0) {
        return null
    }

    return {
        current: fpsHistory[fpsHistory.length - 1],   // 当前 FPS
        average: Math.round(fpsHistory.reduce((a, b) => a + b, 0) / fpsHistory.length),  // 平均 FPS
        min: Math.min(...fpsHistory),                  // 最低 FPS
        max: Math.max(...fpsHistory),                 // 最高 FPS
        samples: fpsHistory.length,                    // 样本数量
    }
}