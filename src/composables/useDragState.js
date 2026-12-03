import { ref, onUnmounted, toRaw } from 'vue'
import rafScheduler from '@/utils/rafScheduler'
import componentStateManager from '@/utils/componentStateManager'

/**
 * 拖拽状态管理 Hook - 管理组件拖拽的生命周期
 * 提供拖拽开始、移动、结束的回调处理
 * @param options - 配置项 { onDragStart, onDragMove, onDragEnd, componentId, initialStyle }
 * @returns { isDragging: Ref<boolean>, startDrag, onMove, endDrag }
 */
export function useDragState(options = {}) {
    const {
        onDragStart,
        onDragMove,
        onDragEnd,
        componentId,
        initialStyle,
    } = options

    const isDragging = ref(false)
    let dragState = null
    let rafTaskId = `drag-${componentId}`

    /**
     * 获取初始样式的纯对象（去除 Vue 响应式）
     */
    const getPlainStyle = () => {
        const style = initialStyle.value || initialStyle
        return toRaw(style)
    }

    /**
     * 开始拖拽 - 初始化拖拽状态
     * @param e - 鼠标事件
     */
    const startDrag = (e) => {
        isDragging.value = true

        const startX = e.clientX
        const startY = e.clientY
        const plainStyle = getPlainStyle()

        dragState = {
            startX,
            startY,
            startTop: Number(plainStyle.top ?? 0),
            startLeft: Number(plainStyle.left ?? 0),
            hasMoved: false,
            startTime: performance.now(),
            moveCount: 0,
        }

        componentStateManager.setActiveComponent(componentId)
        componentStateManager.getOrCreateState(componentId, plainStyle)

        onDragStart?.(e, dragState)
    }

    /**
     * 拖拽移动中 - 使用 RAF 调度更新位置
     * @param e - 鼠标事件
     */
    const onMove = (e) => {
        if (!isDragging.value || !dragState) {
            return
        }

        dragState.moveCount++

        const newPos = {
            top: e.clientY - dragState.startY + dragState.startTop,
            left: e.clientX - dragState.startX + dragState.startLeft,
        }

        componentStateManager.updatePosition(componentId, newPos)

        rafScheduler.schedule(rafTaskId, (timestamp) => {
            onDragMove?.(e, newPos, timestamp, dragState)
            dragState.hasMoved = true
        })
    }

    /**
     * 结束拖拽 - 清理状态并触发回调
     * @param e - 鼠标事件
     */
    const endDrag = (e) => {
        if (!isDragging.value) return

        rafScheduler.cancel(rafTaskId)

        if (dragState?.hasMoved) {
            const finalState = componentStateManager.getState(componentId)
            onDragEnd?.(e, finalState, dragState)
        }

        isDragging.value = false
        dragState = null
        componentStateManager.removeState(componentId)
    }

    onUnmounted(() => {
        rafScheduler.cancel(rafTaskId)
    })

    return {
        isDragging,
        startDrag,
        onMove,
        endDrag,
    }
}
