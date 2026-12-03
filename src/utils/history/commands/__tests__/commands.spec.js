import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMainStore } from '@/store'
import componentList from '@/custom-component/component-list'
import {
    MoveCommand,
    ResizeCommand,
    RotateCommand,
    AddCommand,
    DeleteCommand,
    StyleCommand,
    LayerCommand,
} from '../index'

const vTextDefault = componentList.find((item) => item.component === 'VText')

function makeComponent(id, overrides = {}) {
    return {
        ...JSON.parse(JSON.stringify(vTextDefault)),
        id,
        style: { ...JSON.parse(JSON.stringify(vTextDefault.style)), left: 0, top: 0 },
        ...overrides,
    }
}

let store

beforeEach(() => {
    setActivePinia(createPinia())
    store = useMainStore()
    store.componentData = [
        makeComponent('c1'),
        makeComponent('c2', { style: { ...JSON.parse(JSON.stringify(vTextDefault.style)), left: 300, top: 0 } }),
    ]
})

describe('history commands undo/redo 往返', () => {
    it('MoveCommand：execute 移动到新位置，undo 回原位', async () => {
        const cmd = new MoveCommand({
            componentId: 'c1', prevTop: 0, prevLeft: 0, newTop: 100, newLeft: 50,
        })
        await cmd.execute()
        expect(store.componentData[0].style.top).toBe(100)
        expect(store.componentData[0].style.left).toBe(50)
        await cmd.undo()
        expect(store.componentData[0].style.top).toBe(0)
        expect(store.componentData[0].style.left).toBe(0)
    })

    it('ResizeCommand：execute 应用新宽高，undo 恢复旧宽高', async () => {
        const cmd = new ResizeCommand({
            componentId: 'c1',
            prevWidth: 200, prevHeight: 28, prevTop: 0, prevLeft: 0,
            newWidth: 400, newHeight: 56, newTop: 10, newLeft: 20,
        })
        await cmd.execute()
        expect(store.componentData[0].style.width).toBe(400)
        expect(store.componentData[0].style.height).toBe(56)
        await cmd.undo()
        expect(store.componentData[0].style.width).toBe(200)
        expect(store.componentData[0].style.height).toBe(28)
    })

    it('RotateCommand：execute 设置新角度，undo 恢复旧角度', async () => {
        const cmd = new RotateCommand({ componentId: 'c1', prevRotate: 0, newRotate: 45 })
        await cmd.execute()
        expect(store.componentData[0].style.rotate).toBe(45)
        await cmd.undo()
        expect(store.componentData[0].style.rotate).toBe(0)
    })

    it('AddCommand：execute 追加组件，undo 移除', async () => {
        const added = { ...makeComponent('c3'), id: undefined }
        const cmd = new AddCommand({ component: added })
        expect(store.componentData).toHaveLength(2)
        await cmd.execute()
        expect(store.componentData).toHaveLength(3)
        expect(cmd.getAddedComponentId()).toBeTruthy()
        await cmd.undo()
        expect(store.componentData).toHaveLength(2)
    })

    it('DeleteCommand：execute 删除组件，undo 原位恢复', async () => {
        const victim = JSON.parse(JSON.stringify(store.componentData[0]))
        const cmd = new DeleteCommand({ componentId: 'c1', component: victim, index: 0 })
        expect(store.componentData).toHaveLength(2)
        await cmd.execute()
        expect(store.componentData).toHaveLength(1)
        expect(store.componentData[0].id).toBe('c2')
        await cmd.undo()
        expect(store.componentData).toHaveLength(2)
        expect(store.componentData[0].id).toBe('c1')
    })

    it('StyleCommand：execute 应用新样式，undo 恢复旧样式', async () => {
        const cmd = new StyleCommand({
            componentId: 'c1',
            prevStyle: { fontSize: 14 },
            newStyle: { fontSize: 24 },
        })
        await cmd.execute()
        expect(store.componentData[0].style.fontSize).toBe(24)
        await cmd.undo()
        expect(store.componentData[0].style.fontSize).toBe(14)
    })

    it('LayerCommand：execute 调整层级到新索引，undo 回原索引', async () => {
        const cmd = new LayerCommand({ componentId: 'c2', action: 'up', prevIndex: 1, newIndex: 0 })
        await cmd.execute()
        expect(store.componentData[0].id).toBe('c2')
        await cmd.undo()
        expect(store.componentData[1].id).toBe('c2')
    })
})
