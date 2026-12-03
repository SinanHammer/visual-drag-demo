import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMainStore } from '@/store'

let store

beforeEach(() => {
    setActivePinia(createPinia())
    store = useMainStore()
})

describe('main store 关键 action', () => {
    it('addComponent：追加到末位', () => {
        const component = { id: 'a1', component: 'VText', label: '文字', style: { left: 0, top: 0 } }
        store.addComponent({ component })
        expect(store.componentData).toHaveLength(1)
        expect(store.componentData[0].id).toBe('a1')

        const second = { id: 'a2', component: 'VText', label: '文字', style: { left: 10, top: 10 } }
        store.addComponent({ component: second })
        expect(store.componentData).toHaveLength(2)
        expect(store.componentData[1].id).toBe('a2')
    })

    it('addComponent：指定 index 时插入到该位置', () => {
        store.setComponentData([{ id: 'a1' }, { id: 'a2' }])
        store.addComponent({ component: { id: 'a0' }, index: 0 })
        expect(store.componentData).toHaveLength(3)
        expect(store.componentData[0].id).toBe('a0')
    })

    it('setComponentData：替换为传入值', () => {
        const data = [
            { id: 'x1', component: 'VText', label: 'A', style: { left: 0, top: 0 } },
            { id: 'x2', component: 'VText', label: 'B', style: { left: 10, top: 10 } },
        ]
        store.setComponentData(data)
        expect(store.componentData).toEqual(data)
    })

    it('updateComponentPosition：只更新目标组件位置', () => {
        store.setComponentData([
            { id: 'x1', component: 'VText', label: 'A', style: { left: 0, top: 0, width: 100, height: 30 } },
            { id: 'x2', component: 'VText', label: 'B', style: { left: 20, top: 40, width: 100, height: 30 } },
        ])
        store.updateComponentPosition('x1', { top: 100, left: 50 })
        expect(store.componentData[0].style.top).toBe(100)
        expect(store.componentData[0].style.left).toBe(50)
        expect(store.componentData[1].style.top).toBe(40)
        expect(store.componentData[1].style.left).toBe(20)
    })
})
