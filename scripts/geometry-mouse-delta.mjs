/**
 * GIS-04 验收：旋转态角点缩放的鼠标增量逆变换对照（0—360° 每 15°）。
 *
 * 场景：200×200 组件旋转 θ 后，从右下角点出发以真实屏幕位移 Δ=(20,10) 拖拽，
 * 期望尺寸变化 = 鼠标增量经旋转逆变换（R(-θ)·Δ）投影到本地轴。
 * 验收标准：实现值（含 Math.round 取整）与理论连续值的最大偏差 < 1 px。
 *
 * 运行：node scripts/geometry-mouse-delta.mjs → 输出 MOUSE_DELTA_OK / FAILED
 */
import calculate from '../src/utils/calculateComponentPositonAndSize.js'

const results = []
for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180
    const cos = Math.cos(rad)
    const sin = Math.sin(rad)
    const style = { width: 200, height: 200, rotate: deg, left: 300, top: 200 }
    const center = { x: 400, y: 300 }
    // 旋转后的 rb 屏幕点
    const rbX = center.x + 100 * cos - 100 * sin
    const rbY = center.y + 100 * sin + 100 * cos
    const symmetricPoint = { x: 2 * center.x - rbX, y: 2 * center.y - rbY }
    // 真实鼠标增量 Δ=(20,10)
    const curPositon = { x: rbX + 20, y: rbY + 10 }

    calculate('rb', style, curPositon, style.width / style.height, false, {
        center,
        curPoint: { x: rbX, y: rbY },
        symmetricPoint,
    })

    const expectedW = 200 + (20 * cos + 10 * sin)
    const expectedH = 200 + (-20 * sin + 10 * cos)
    results.push({
        deg,
        actualW: style.width,
        actualH: style.height,
        dW: +(style.width - expectedW).toFixed(2),
        dH: +(style.height - expectedH).toFixed(2),
    })
}

const maxDW = Math.max(...results.map((r) => Math.abs(r.dW)))
const maxDH = Math.max(...results.map((r) => Math.abs(r.dH)))
const worst = results.reduce((a, b) =>
    Math.abs(b.dW) + Math.abs(b.dH) > Math.abs(a.dW) + Math.abs(a.dH) ? b : a,
)

for (const r of results) {
    console.log(
        `${String(r.deg).padStart(3)}°  w=${String(r.actualW).padStart(4)}  h=${String(r.actualH).padStart(4)}  Δw=${r.dW}  Δh=${r.dH}`,
    )
}
console.log(`max |Δw|=${maxDW}px  max |Δh|=${maxDH}px  worst@${worst.deg}°`)

const ok = maxDW <= 1 && maxDH <= 1
console.log(`MOUSE_DELTA_${ok ? 'OK' : 'FAILED'} (acceptance: < 1px)`)
process.exit(ok ? 0 : 1)
