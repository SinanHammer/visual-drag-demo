import { swap } from '@/utils/utils'
import toast from '@/utils/toast'

// 组件元信息域：动画/事件/锁定/图层（针对 curComponent 的 recordSnapshot 变更）
export function useComponentMeta({ componentData, curComponent, curComponentIndex, recordSnapshot }) {
    const addAnimation = (animation) => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.animations.push(animation)
            }
        }, '添加动画')
    }

    const removeAnimation = (index) => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.animations.splice(index, 1)
            }
        }, '移除动画')
    }

    const alterAnimation = ({ index, data = {} }) => {
        if (!curComponent.value || typeof index !== 'number') return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component && component.animations[index]) {
                component.animations[index] = { ...component.animations[index], ...data }
            }
        }, '修改动画')
    }

    const addEvent = ({ event, param }) => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.events[event] = param
            }
        }, '添加事件')
    }

    const removeEvent = (event) => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                delete component.events[event]
            }
        }, '移除事件')
    }

    const upComponent = () => {
        if (curComponentIndex.value < componentData.value.length - 1) {
            const idx = curComponentIndex.value
            recordSnapshot(draft => {
                swap(draft, idx, idx + 1)
            }, '上移图层')
            curComponentIndex.value = idx + 1
        } else {
            toast('已经到顶了')
        }
    }

    const downComponent = () => {
        if (curComponentIndex.value > 0) {
            const idx = curComponentIndex.value
            recordSnapshot(draft => {
                swap(draft, idx, idx - 1)
            }, '下移图层')
            curComponentIndex.value = idx - 1
        } else {
            toast('已经到底了')
        }
    }

    const topComponent = () => {
        if (curComponentIndex.value < componentData.value.length - 1) {
            const idx = curComponentIndex.value
            const comp = curComponent.value
            recordSnapshot(draft => {
                draft.splice(idx, 1)
                draft.push(comp)
            }, '置顶图层')
            curComponentIndex.value = componentData.value.length - 1
        } else {
            toast('已经到顶了')
        }
    }

    const bottomComponent = () => {
        if (curComponentIndex.value > 0) {
            const idx = curComponentIndex.value
            const comp = curComponent.value
            recordSnapshot(draft => {
                draft.splice(idx, 1)
                draft.unshift(comp)
            }, '置底图层')
            curComponentIndex.value = 0
        } else {
            toast('已经到底了')
        }
    }

    const lock = () => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.isLock = true
            }
        }, '锁定组件')
    }

    const unlock = () => {
        if (!curComponent.value) return
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === curComponent.value.id)
            if (component) {
                component.isLock = false
            }
        }, '解锁组件')
    }

    return {
        addAnimation,
        removeAnimation,
        alterAnimation,
        addEvent,
        removeEvent,
        upComponent,
        downComponent,
        topComponent,
        bottomComponent,
        lock,
        unlock,
    }
}
