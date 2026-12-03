import { describe, expect, it } from 'vitest'
import { registerComponents } from '@/custom-component'

const base = [
    'CircleShape',
    'Picture',
    'VText',
    'VButton',
    'Group',
    'RectShape',
    'LineShape',
    'VTable',
    'VChart',
    'VScrollTable',
    'VTimer',
    'VCarousel',
    'VIFrame',
    'VVideo',
]
const svgs = ['SVGStar', 'SVGTriangle']
const gis = ['VMap', 'VHeatmap', 'VFlowMap', 'VAdminMap', 'VTimeline']

describe('registerComponents', () => {
    it('注册全部组件与属性面板', () => {
        const registered = {}
        const app = {
            component: (name, component) => {
                registered[name] = component
            },
        }

        registerComponents(app)

        const expected = [...base, ...svgs, ...gis].flatMap(key => [key, `${key}Attr`])
        expect(Object.keys(registered).sort()).toEqual([...expected].sort())
        expected.forEach(name => {
            expect(typeof registered[name].__asyncLoader).toBe('function')
        })
    })
})
