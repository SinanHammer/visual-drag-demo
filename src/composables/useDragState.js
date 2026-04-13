import { ref, onUnmounted } from 'vue'
import rafScheduler from '@/utils/rafScheduler'
import componentStateManager from '@/utils/componentStateManager'

/**
 * 拖拽状态管理 Hook - 管理组件拖拽的生命周期
 * 提供拖拽开始、移动、结束的回调处理
 * @param options - 配置项 { onDragStart, onDragMove, onDragEnd, componentId, initialStyle }
 * @returns { isDragging, startDrag, onMove, endDrag }
 */
export function useDragState(options = {}) {
    const {
        onDragStart,
        onDragMove,
        onDragEnd,
        componentId,
        initialStyle
    } = options

    const isDragging = ref(false)      // 是否正在拖拽
    let dragState = null               // 拖拽状态数据
    let rafTaskId = `drag-${componentId}`  // RAF 任务 ID

    /**
     * 开始拖拽 - 初始化拖拽状态
     * @param e - 鼠标事件
     */
    const startDrag = (e) => {
        isDragging.value = true

        const startX = e.clientX
        const startY = e.clientY

        dragState = {
            startX,                     // 起始 X 坐标
            startY,                     // 起始 Y 坐标
            startTop: Number(initialStyle.top),   // 起始 top 值
            startLeft: Number(initialStyle.left), // 起始 left 值
            hasMoved: false,            // 是否已移动
            startTime: performance.now(),  // 开始时间
            moveCount: 0               // 移动次数
        }

        componentStateManager.setActiveComponent(componentId)
        componentStateManager.getOrCreateState(componentId, initialStyle)

        onDragStart?.(e, dragState)
    }

    /**
     * 拖拽移动中 - 使用 RAF 调度更新位置
     * @param e - 鼠标事件
     */
    const onMove = (e) => {
        if (!isDragging.value || !dragState) return

        dragState.moveCount++

        const newPos = {
            top: e.clientY - dragState.startY + dragState.startTop,
            left: e.clientX - dragState.startX + dragState.startLeft
        }

        componentStateManager.updatePosition(componentId, newPos)

        // 使用 RAF 调度器优化性能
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

    // 组件卸载时清理 RAF 任务
    onUnmounted(() => {
        rafScheduler.cancel(rafTaskId)
    })

    return {
        isDragging,
        startDrag,
        onMove,
        endDrag
    }
}