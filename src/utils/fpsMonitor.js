let frameCount = 0
let lastTime = performance.now()
let fpsHistory = []

const measureFPS = () => {
    frameCount++
    const now = performance.now()

    if (now - lastTime >= 1000) {
        const fps = Math.round(frameCount * 1000 / (now - lastTime))
        fpsHistory.push(fps)

        if (fpsHistory.length > 60) {
            fpsHistory.shift()
        }

        const avgFPS = Math.round(fpsHistory.reduce((a, b) => a + b, 0) / fpsHistory.length)
        const minFPS = Math.min(...fpsHistory)
        const maxFPS = Math.max(...fpsHistory)

        console.log(
            `%c[FPS Monitor] Current: ${fps}fps | Avg: ${avgFPS}fps | Min: ${minFPS}fps | Max: ${maxFPS}fps`,
            fps >= 50 ? 'color: green; font-weight: bold;' :
            fps >= 30 ? 'color: orange; font-weight: bold;' :
            'color: red; font-weight: bold;'
        )

        frameCount = 0
        lastTime = now
    }

    requestAnimationFrame(measureFPS)
}

export function startFPSMonitor() {
    console.log('%c[FPS Monitor] Started - Performance monitoring active', 'color: blue; font-size: 14px;')
    measureFPS()
}

export function stopFPSMonitor() {
    console.log('%c[FPS Monitor] Stopped', 'color: gray;')
}

export function getFPSStats() {
    if (fpsHistory.length === 0) {
        return null
    }

    return {
        current: fpsHistory[fpsHistory.length - 1],
        average: Math.round(fpsHistory.reduce((a, b) => a + b, 0) / fpsHistory.length),
        min: Math.min(...fpsHistory),
        max: Math.max(...fpsHistory),
        samples: fpsHistory.length
    }
}
