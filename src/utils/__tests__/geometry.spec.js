import { describe, it, expect } from 'vitest'
import {
    sin, cos, calculateRotatedPointCoordinate,
    getRotatedPointCoordinate, getCenterPoint, mod360,
} from '../geometry'

describe('geometry', () => {
    it('sin/cos 接受角度制', () => {
        expect(sin(90)).toBeCloseTo(1)
        expect(cos(0)).toBe(1)
        expect(sin(30)).toBeCloseTo(0.5)
    })
    it('calculateRotatedPointCoordinate 绕中心旋转', () => {
        // 点 (10,0) 绕原点转 90° → (0,10)
        const r = calculateRotatedPointCoordinate({ x: 10, y: 0 }, { x: 0, y: 0 }, 90)
        expect(r.x).toBeCloseTo(0)
        expect(r.y).toBeCloseTo(10)
    })
    it('getCenterPoint 返回两点中点（回归 0b79711）', () => {
        expect(getCenterPoint({ x: 0, y: 0 }, { x: 10, y: 20 }))
        .toEqual({ x: 5, y: 10 })
    })
    it('getRotatedPointCoordinate rotate=0 时返回未旋转角点', () => {
        const style = { left: 0, top: 0, width: 10, height: 10, rotate: 0 }
        expect(getRotatedPointCoordinate(style, { x: 5, y: 5 }, 'rb'))
        .toEqual({ x: 10, y: 10 })
    })
    it('mod360 归一化到 [0,360)', () => {
        expect(mod360(-90)).toBe(270)
        expect(mod360(450)).toBe(90)
        expect(mod360(360)).toBe(0)
    })
})
