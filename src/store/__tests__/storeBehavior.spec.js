import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/utils/toast', () => ({ default: vi.fn() }))

import toast from '@/utils/toast'
import { useMainStore } from '@/store'

function makeComponent(id, style = {}) {
    return {
        id,
        component: 'VText',
        label: `组件${id}`,
        animations: [],
        style: { left: 0, top: 0, width: 100, height: 30, ...style },
    }
}

let store

beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    store = useMainStore()
})

describe('recordSnapshot 双形态', () => {
    it('recipe 形态：应用变更并入栈，可撤销', () => {
        store.setComponentData([makeComponent('c1')])
        store.recordSnapshot(draft => {
            draft.push(makeComponent('c2'))
        }, '添加组件')

        expect(store.componentData).toHaveLength(2)
        expect(store.undoStack).toHaveLength(1)
        expect(store.canUndo).toBe(true)
    })

    it('命令对象形态：只入栈记录，不调用 execute（调用方自行应用变更）', async () => {
        let executed = false
        const command = {
            description: '外部命令',
            execute: async () => { executed = true },
            undo: async () => {},
        }
        await store.recordSnapshot(command)

        expect(executed).toBe(false)
        expect(store.undoStack).toHaveLength(1)
        expect(store.undoStack[0].command.description).toBe('外部命令')
    })
})

describe('剪贴板行为', () => {
    beforeEach(() => {
        store.setComponentData([makeComponent('a1', { top: 100, left: 200 })])
        store.setCurComponent({ component: store.componentData[0], index: 0 })
    })

    it('复制后非鼠标路径粘贴：新 id 且 top/left 各偏移 10', () => {
        store.copy()
        store.paste(false)

        expect(store.componentData).toHaveLength(2)
        const pasted = store.componentData[1]
        expect(pasted.id).not.toBe('a1')
        expect(pasted.style.top).toBe(110)
        expect(pasted.style.left).toBe(210)
        expect(store.canUndo).toBe(true)
    })

    it('鼠标路径粘贴落到右键菜单位置', () => {
        store.showContextMenu({ top: 55, left: 66 })
        store.copy()
        store.paste(true)

        const pasted = store.componentData[1]
        expect(pasted.style.top).toBe(55)
        expect(pasted.style.left).toBe(66)
    })

    it('未选中组件时复制提示且不记录', () => {
        store.setCurComponent({ component: null, index: null })
        store.copy()

        expect(toast).toHaveBeenCalledWith('请选择组件')
        expect(store.copyData).toBeNull()
    })

    it('剪切后粘贴：组件回到画布且剪贴板清空', () => {
        store.cut()
        expect(store.componentData).toHaveLength(0)
        expect(store.isCut).toBe(true)

        store.paste(false)
        expect(store.componentData).toHaveLength(1)
        expect(store.componentData[0].id).not.toBe('a1')
        expect(store.copyData).toBeNull()
    })

    it('剪切未粘贴时再次复制：先恢复被剪组件到原位置', () => {
        store.setComponentData([
            makeComponent('a1'),
            makeComponent('a2'),
        ])
        store.setCurComponent({ component: store.componentData[0], index: 0 })

        store.cut()
        expect(store.componentData.map(c => c.id)).toEqual(['a2'])

        store.setCurComponent({ component: store.componentData[0], index: 0 })
        store.copy()

        expect(store.componentData.map(c => c.id)).toEqual(['a1', 'a2'])
        expect(store.copyData.data.id).toBe('a2')
        expect(store.isCut).toBe(false)
    })
})

describe('图层调整行为', () => {
    it('topComponent：移到末位且选中索引同步', () => {
        store.setComponentData([makeComponent('a1'), makeComponent('a2')])
        store.setCurComponent({ component: store.componentData[0], index: 0 })

        store.topComponent()

        expect(store.componentData.map(c => c.id)).toEqual(['a2', 'a1'])
        expect(store.curComponentIndex).toBe(1)
    })

    it('末位再上移：提示"已经到顶了"且顺序不变', () => {
        store.setComponentData([makeComponent('a1'), makeComponent('a2')])
        store.setCurComponent({ component: store.componentData[1], index: 1 })

        store.upComponent()

        expect(toast).toHaveBeenCalledWith('已经到顶了')
        expect(store.componentData.map(c => c.id)).toEqual(['a1', 'a2'])
        expect(store.curComponentIndex).toBe(1)
    })

    it('首位再下移：提示"已经到底了"且顺序不变', () => {
        store.setComponentData([makeComponent('a1'), makeComponent('a2')])
        store.setCurComponent({ component: store.componentData[0], index: 0 })

        store.downComponent()

        expect(toast).toHaveBeenCalledWith('已经到底了')
        expect(store.componentData.map(c => c.id)).toEqual(['a1', 'a2'])
        expect(store.curComponentIndex).toBe(0)
    })

    it('bottomComponent：移到首位且选中索引归零', () => {
        store.setComponentData([makeComponent('a1'), makeComponent('a2')])
        store.setCurComponent({ component: store.componentData[1], index: 1 })

        store.bottomComponent()

        expect(store.componentData.map(c => c.id)).toEqual(['a2', 'a1'])
        expect(store.curComponentIndex).toBe(0)
    })
})

describe('选中组件元信息操作', () => {
    it('未选中时 addAnimation 为无操作', () => {
        store.setComponentData([makeComponent('a1')])
        store.setCurComponent({ component: null, index: null })

        store.addAnimation({ name: 'fadeIn' })

        expect(store.componentData[0].animations).toEqual([])
        expect(store.undoStack).toHaveLength(0)
    })

    it('选中时 addAnimation 写入组件且入栈', () => {
        store.setComponentData([makeComponent('a1')])
        store.setCurComponent({ component: store.componentData[0], index: 0 })

        store.addAnimation({ name: 'fadeIn' })

        expect(store.componentData[0].animations).toHaveLength(1)
        expect(store.undoStack).toHaveLength(1)
    })
})

describe('撤销/重做行为', () => {
    it('undo 恢复修改前的位置，redo 回到修改后', async () => {
        store.setComponentData([makeComponent('c1', { top: 5 })])
        store.updateComponentPosition('c1', { top: 50 })
        expect(store.componentData[0].style.top).toBe(50)

        await store.undo()
        expect(store.componentData[0].style.top).toBe(5)

        await store.redo()
        expect(store.componentData[0].style.top).toBe(50)
    })

    it('同描述的连续变更在合并窗口内合并为一条', () => {
        store.setComponentData([makeComponent('c1')])
        store.recordSnapshot(draft => { draft[0].style.top = 10 }, '拖动组件')
        store.recordSnapshot(draft => { draft[0].style.top = 20 }, '拖动组件')

        expect(store.undoStack).toHaveLength(1)

        return store.undo().then(() => {
            expect(store.componentData[0].style.top).toBe(0)
        })
    })

    it('undo 后的新变更清空 redoStack', async () => {
        store.setComponentData([makeComponent('c1')])
        store.recordSnapshot(draft => { draft[0].style.top = 10 }, '变更一')
        await store.undo()
        expect(store.canRedo).toBe(true)

        store.recordSnapshot(draft => { draft[0].style.top = 30 }, '变更二')
        expect(store.canRedo).toBe(false)
    })

    it('栈深以 50 为上限裁剪，最早的记录先移除', () => {
        for (let i = 0; i < 51; i++) {
            store.recordSnapshot(draft => {}, `变更${i}`)
        }
        expect(store.undoStack).toHaveLength(50)
        expect(store.undoStack[0].description).toBe('变更1')
    })

    it('undo 后选中组件已不存在时选中态清空', async () => {
        store.setComponentData([makeComponent('c2')])
        store.recordSnapshot(draft => { draft.push(makeComponent('c1')) }, '添加c1')
        store.setCurComponent({ component: store.componentData[1], index: 1 })

        await store.undo()
        expect(store.componentData).toHaveLength(1)
        expect(store.curComponent).toBeNull()
        expect(store.curComponentIndex).toBeNull()
    })

    it('undo 后选中组件仍在时校正其索引', async () => {
        store.setComponentData([makeComponent('c1'), makeComponent('c2')])
        store.setCurComponent({ component: store.componentData[0], index: 0 })
        store.recordSnapshot(draft => { draft.splice(0, 1) }, '删除c1')

        await store.undo()
        expect(store.componentData).toHaveLength(2)
        expect(store.curComponent.id).toBe('c1')
        expect(store.curComponentIndex).toBe(0)
    })

    it('clearHistory 清空双栈', () => {
        store.setComponentData([makeComponent('c1')])
        store.recordSnapshot(draft => {}, '变更')
        store.clearHistory()

        expect(store.undoStack).toHaveLength(0)
        expect(store.canUndo).toBe(false)
    })

    it('getHistoryInfo 返回栈计数', () => {
        store.setComponentData([makeComponent('c1')])
        store.recordSnapshot(draft => {}, '变更')
        const info = store.getHistoryInfo()

        expect(info.undoCount).toBe(1)
        expect(info.redoCount).toBe(0)
        expect(info.canUndo).toBe(true)
    })
})
