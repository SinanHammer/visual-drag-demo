/* eslint-disable no-lonely-if */
import { calculateRotatedPointCoordinate, getCenterPoint } from './translate'

// 八个控制点名称到计算函数的映射
const funcs = {
    lt: calculateLeftTop,   // 左上角
    t: calculateTop,        // 顶部中心
    rt: calculateRightTop,  // 右上角
    r: calculateRight,      // 右侧中心
    rb: calculateRightBottom, // 右下角
    b: calculateBottom,     // 底部中心
    lb: calculateLeftBottom,  // 左下角
    l: calculateLeft,       // 左侧 中心
}

/**
 * 计算左上角调整后的新样式（处理拖拽左上角控制点）
 * 根据当前点和对称点计算新的宽高和位置
 */
function calculateLeftTop(style, curPositon, proportion, needLockProportion, pointInfo) {
    const { symmetricPoint } = pointInfo
    let newCenterPoint = getCenterPoint(curPositon)
    let newTopLeftPoint = calculateRotatedPointCoordinate(curPositon, newCenterPoint, -style.rotate)
    let newBottomRightPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)
  
    let newWidth = newBottomRightPoint.x - newTopLeftPoint.x
    let newHeight = newBottomRightPoint.y - newTopLeftPoint.y

    if (needLockProportion) {
        if (newWidth / newHeight > proportion) {
            newTopLeftPoint.x += Math.abs(newWidth - newHeight * proportion)
            newWidth = newHeight * proportion
        } else {
            newTopLeftPoint.y += Math.abs(newHeight - newWidth / proportion)
            newHeight = newWidth / proportion
        }

        const rotatedTopLeftPoint = calculateRotatedPointCoordinate(newTopLeftPoint, newCenterPoint, style.rotate)
        newCenterPoint = getCenterPoint(rotatedTopLeftPoint)
        newTopLeftPoint = calculateRotatedPointCoordinate(rotatedTopLeftPoint, newCenterPoint, -style.rotate)
        newBottomRightPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)
    
        newWidth = newBottomRightPoint.x - newTopLeftPoint.x
        newHeight = newBottomRightPoint.y - newTopLeftPoint.y
    }

    if (newWidth > 0 && newHeight > 0) {
        style.width = Math.round(newWidth)
        style.height = Math.round(newHeight)
        style.left = Math.round(newTopLeftPoint.x)
        style.top = Math.round(newTopLeftPoint.y)
    }
}

/**
 * 计算右上角调整后的新样式
 */
function calculateRightTop(style, curPositon, proportion, needLockProportion, pointInfo) {
    const { symmetricPoint } = pointInfo
    let newCenterPoint = getCenterPoint(curPositon)     
    let newTopRightPoint = calculateRotatedPointCoordinate(curPositon, newCenterPoint, -style.rotate)
    let newBottomLeftPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)
  
    let newWidth = newTopRightPoint.x - newBottomLeftPoint.x
    let newHeight = newBottomLeftPoint.y - newTopRightPoint.y

    if (needLockProportion) {
        if (newWidth / newHeight > proportion) {
            newTopRightPoint.x -= Math.abs(newWidth - newHeight * proportion)
            newWidth = newHeight * proportion
        } else {
            newTopRightPoint.y += Math.abs(newHeight - newWidth / proportion)
            newHeight = newWidth / proportion
        }

        const rotatedTopRightPoint = calculateRotatedPointCoordinate(newTopRightPoint, newCenterPoint, style.rotate)
        newCenterPoint = getCenterPoint(curPositon)
        newTopRightPoint = calculateRotatedPointCoordinate(rotatedTopRightPoint, newCenterPoint, -style.rotate)
        newBottomLeftPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)
  
        newWidth = newTopRightPoint.x - newBottomLeftPoint.x
        newHeight = newBottomLeftPoint.y - newTopRightPoint.y
    }
    
    if (newWidth > 0 && newHeight > 0) {
        style.width = Math.round(newWidth)
        style.height = Math.round(newHeight)
        style.left = Math.round(newBottomLeftPoint.x)
        style.top = Math.round(newTopRightPoint.y)
    }
}

/**
 * 计算右下角调整后的新样式
 */
function calculateRightBottom(style, curPositon, proportion, needLockProportion, pointInfo) {
    const { symmetricPoint } = pointInfo
    let newCenterPoint = getCenterPoint(curPositon)
    let newTopLeftPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)
    let newBottomRightPoint = calculateRotatedPointCoordinate(curPositon, newCenterPoint, -style.rotate)
  
    let newWidth = newBottomRightPoint.x - newTopLeftPoint.x
    let newHeight = newBottomRightPoint.y - newTopLeftPoint.y

    if (needLockProportion) {
        if (newWidth / newHeight > proportion) {
            newBottomRightPoint.x -= Math.abs(newWidth - newHeight * proportion)
            newWidth = newHeight * proportion
        } else {
            newBottomRightPoint.y -= Math.abs(newHeight - newWidth / proportion)
            newHeight = newWidth / proportion
        }

        const rotatedBottomRightPoint = calculateRotatedPointCoordinate(newBottomRightPoint, newCenterPoint, style.rotate)
        newCenterPoint = getCenterPoint(curPositon)
        newTopLeftPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)
        newBottomRightPoint = calculateRotatedPointCoordinate(rotatedBottomRightPoint, newCenterPoint, -style.rotate)
  
        newWidth = newBottomRightPoint.x - newTopLeftPoint.x
        newHeight = newBottomRightPoint.y - newTopLeftPoint.y
    }

    if (newWidth > 0 && newHeight > 0) {
        style.width = Math.round(newWidth)
        style.height = Math.round(newHeight)
        style.left = Math.round(newTopLeftPoint.x)
        style.top = Math.round(newTopLeftPoint.y)
    }
}

/**
 * 计算左下角调整后的新样式
 */
function calculateLeftBottom(style, curPositon, proportion, needLockProportion, pointInfo) {
    const { symmetricPoint } = pointInfo
    let newCenterPoint = getCenterPoint(curPositon)
    let newTopRightPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)
    let newBottomLeftPoint = calculateRotatedPointCoordinate(curPositon, newCenterPoint, -style.rotate)

    let newWidth = newTopRightPoint.x - newBottomLeftPoint.x
    let newHeight = newBottomLeftPoint.y - newTopRightPoint.y

    if (needLockProportion) {
        if (newWidth / newHeight > proportion) {
            newBottomLeftPoint.x += Math.abs(newWidth - newHeight * proportion)
            newWidth = newHeight * proportion
        } else {
            newBottomLeftPoint.y -= Math.abs(newHeight - newWidth / proportion)
            newHeight = newWidth / proportion
        }

        const rotatedBottomLeftPoint = calculateRotatedPointCoordinate(newBottomLeftPoint, newCenterPoint, style.rotate)
        newCenterPoint = getCenterPoint(curPositon)
        newTopRightPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)
        newBottomLeftPoint = calculateRotatedPointCoordinate(rotatedBottomLeftPoint, newCenterPoint, -style.rotate)

        newWidth = newTopRightPoint.x - newBottomLeftPoint.x
        newHeight = newBottomLeftPoint.y - newTopRightPoint.y
    }

    if (newWidth > 0 && newHeight > 0) {
        style.width = Math.round(newWidth)
        style.height = Math.round(newHeight)
        style.left = Math.round(newBottomLeftPoint.x)
        style.top = Math.round(newTopRightPoint.y)
    }
}

/**
 * 计算顶部中心点调整后的新样式
 */
function calculateTop(style, curPositon, proportion, needLockProportion, pointInfo) {
    const { symmetricPoint } = pointInfo
    let newCenterPoint = getCenterPoint(curPositon)     
    let newTopCenterPoint = calculateRotatedPointCoordinate(curPositon, newCenterPoint, -style.rotate)
    let newBottomCenterPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)

    let newHeight = newBottomCenterPoint.y - newTopCenterPoint.y

    if (newHeight > 0) {
        style.height = Math.round(newHeight)
        style.top = Math.round(newTopCenterPoint.y)
    }
}

/**
 * 计算右侧中心点调整后的新样式
 */
function calculateRight(style, curPositon, proportion, needLockProportion, pointInfo) {
    const { symmetricPoint } = pointInfo
    let newCenterPoint = getCenterPoint(curPositon)
    let newRightCenterPoint = calculateRotatedPointCoordinate(curPositon, newCenterPoint, -style.rotate)
    let newLeftCenterPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)

    let newWidth = newRightCenterPoint.x - newLeftCenterPoint.x

    if (newWidth > 0) {
        style.width = Math.round(newWidth)
        style.left = Math.round(newLeftCenterPoint.x)
    }
}

/**
 * 计算底部中心点调整后的新样式
 */
function calculateBottom(style, curPositon, proportion, needLockProportion, pointInfo) {
    const { symmetricPoint } = pointInfo
    let newCenterPoint = getCenterPoint(curPositon)
    let newBottomCenterPoint = calculateRotatedPointCoordinate(curPositon, newCenterPoint, -style.rotate)
    let newTopCenterPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)

    let newHeight = newBottomCenterPoint.y - newTopCenterPoint.y

    if (newHeight > 0) {
        style.height = Math.round(newHeight)
        style.top = Math.round(newTopCenterPoint.y)
    }
}

/**
 * 计算左侧中心点调整后的新样式
 */
function calculateLeft(style, curPositon, proportion, needLockProportion, pointInfo) {
    const { symmetricPoint } = pointInfo
    let newCenterPoint = getCenterPoint(curPositon)
    let newLeftCenterPoint = calculateRotatedPointCoordinate(curPositon, newCenterPoint, -style.rotate)
    let newRightCenterPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)

    let newWidth = newRightCenterPoint.x - newLeftCenterPoint.x

    if (newWidth > 0) {
        style.width = Math.round(newWidth)
        style.left = Math.round(newLeftCenterPoint.x)
    }
}

/**
 * 根据控制点名称计算组件新的位置和尺寸
 * @param name - 控制点名称
 * @param style - 当前样式
 * @param curPositon - 当前位置
 * @param proportion - 宽高比
 * @param needLockProportion - 是否需要锁定比例
 * @param pointInfo - 其他点信息（对称点等）
 */
function calculateComponentPositonAndSize(name, style, curPositon, proportion, needLockProportion, pointInfo) {
    funcs[name] && funcs[name](style, curPositon, proportion, needLockProportion, pointInfo)
}

export default calculateComponentPositonAndSize