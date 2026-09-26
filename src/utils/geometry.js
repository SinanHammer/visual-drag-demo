/** Pure geometry helpers used by the editor resize/rotate calculations. */

function angleToRadian(angle) {
    return angle * Math.PI / 180
}

export function sin(angle) {
    return Math.sin(angleToRadian(angle))
}

export function cos(angle) {
    return Math.cos(angleToRadian(angle))
}

export function calculateRotatedPointCoordinate(point, center, rotate) {
    return {
        x: (point.x - center.x) * cos(rotate) - (point.y - center.y) * sin(rotate) + center.x,
        y: (point.x - center.x) * sin(rotate) + (point.y - center.y) * cos(rotate) + center.y,
    }
}

export function getRotatedPointCoordinate(style, center, name) {
    const points = {
        t: { x: style.left + style.width / 2, y: style.top },
        b: { x: style.left + style.width / 2, y: style.top + style.height },
        l: { x: style.left, y: style.top + style.height / 2 },
        r: { x: style.left + style.width, y: style.top + style.height / 2 },
        lt: { x: style.left, y: style.top },
        rt: { x: style.left + style.width, y: style.top },
        lb: { x: style.left, y: style.top + style.height },
        rb: { x: style.left + style.width, y: style.top + style.height },
    }
    return calculateRotatedPointCoordinate(points[name] || points.rb, center, style.rotate)
}

export function getCenterPoint(style) {
    return {
        x: style.left + style.width / 2,
        y: style.top + style.height / 2,
    }
}

export function mod360(angle) {
    return (angle % 360 + 360) % 360
}
