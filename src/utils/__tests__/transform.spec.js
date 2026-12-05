import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMainStore } from '@/store'
import { getShapeStyle, getComponentRotatedStyle, getCanvasStyle, createGroupStyle } from '@/utils/style'
import changeComponentsSizeWithScale from '@/utils/changeComponentsSizeWithScale'

beforeEach(() => {
    setActivePinia(createPinia())
})

describe('getShapeStyle：基础样式转 CSS', () => {
    it('数值属性加 px，rotate 转 transform，空值跳过', () => {
        const result = getShapeStyle({
            width: 100,
            height: 50,
            top: 10,
            left: 20,
            rotate: 30,
            fontSize: undefined,
        })
        expect(result).toEqual({
            width: '100px',
            height: '50px',
            top: '10px',
            left: '20px',
            transform: 'rotate(30deg)',
        })
    })
})

describe('getComponentRotatedStyle：旋转后的包围盒', () => {
    it('rotate 为 0 时只补 bottom/right', () => {
        const result = getComponentRotatedStyle({ width: 100, height: 50, top: 10, left: 20, rotate: 0 })
        expect(result.bottom).toBe(60)
        expect(result.right).toBe(120)
        expect(result.width).toBe(100)
        expect(result.height).toBe(50)
    })

    it('rotate 90 度时宽高互换并调整位置', () => {
        const result = getComponentRotatedStyle({ width: 100, height: 50, top: 10, left: 20, rotate: 90 })
        expect(result.width).toBeCloseTo(50)
        expect(result.height).toBeCloseTo(100)
        expect(result.left).toBeCloseTo(45)
        expect(result.top).toBeCloseTo(-15)
        expect(result.bottom).toBeCloseTo(result.top + result.height)
        expect(result.right).toBeCloseTo(result.left + result.width)
    })
})

describe('getCanvasStyle：画布样式过滤', () => {
    it('过滤 width/height/scale，fontSize 加 px', () => {
        const result = getCanvasStyle({
            width: 1920,
            height: 1080,
            scale: 100,
            fontSize: 14,
            color: '#fff',
        })
        expect(result).toEqual({ fontSize: '14px', color: '#fff' })
    })
})

describe('createGroupStyle：组合子组件相对定位', () => {
    it('子组件转为相对父分组的百分比样式，已有 groupStyle 的子组件不动', () => {
        const group = {
            style: { left: 100, top: 50, width: 200, height: 100, rotate: 0 },
            propValue: [
                {
                    component: 'VText',
                    style: { left: 150, top: 75, width: 100, height: 50, fontSize: 14 },
                    groupStyle: {},
                },
                { component: 'VText', style: { left: 0, top: 0 }, groupStyle: { left: '10%' } },
            ],
        }
        createGroupStyle(group)
        const first = group.propValue[0].groupStyle
        expect(first.left).toBe('25%')
        expect(first.top).toBe('25%')
        expect(first.width).toBe('50%')
        expect(first.height).toBe('50%')
        expect(first.fontSize).toBe('14px')
        expect(group.propValue[1].groupStyle).toEqual({ left: '10%' })
    })
})

describe('changeComponentsSizeWithScale：快照分支', () => {
    it('按 lastScale 与目标 scale 等比换算并返回新数组，不改 store', () => {
        const store = useMainStore()
        const snapshot = [
            {
                id: 's1',
                lastScale: 50,
                style: { left: 100, top: 40, width: 200, height: 0, fontSize: 0 },
            },
        ]
        const result = changeComponentsSizeWithScale(100, snapshot)
        expect(result[0].style.left).toBe(200)
        expect(result[0].style.top).toBe(80)
        expect(result[0].style.width).toBe(400)
        expect(result[0].style.height).toBe(1)
        expect(result[0].style.fontSize).toBe(1)
        expect(store.componentData).toHaveLength(0)
    })
})
