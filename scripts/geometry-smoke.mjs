import assert from 'node:assert/strict'
import {
    calculateRotatedPointCoordinate,
    getCenterPoint,
    getRotatedPointCoordinate,
    mod360,
} from '../src/utils/geometry.js'

const close = (actual, expected, epsilon = 1e-9) => {
    assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} != ${expected}`)
}

const style = { left: 10, top: 20, width: 120, height: 80, rotate: 0 }
// getCenterPoint(p1, p2) 为两点中点；组件中心 = 对角点中点
const center = getCenterPoint(
    { x: style.left, y: style.top },
    { x: style.left + style.width, y: style.top + style.height },
)

for (let angle = 0; angle <= 360; angle += 15) {
    style.rotate = angle
    const point = getRotatedPointCoordinate(style, center, 'lt')
    const restored = calculateRotatedPointCoordinate(point, center, -angle)
    close(restored.x, style.left)
    close(restored.y, style.top)
}

close(mod360(-90), 270)
close(mod360(450), 90)
console.log('GEOMETRY_SMOKE_OK')
