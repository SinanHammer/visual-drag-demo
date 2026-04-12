import { ref, onUnmounted } from 'vue'
import rafScheduler from '@/utils/rafScheduler'
import componentStateManager from '@/utils/componentStateManager'

export function useDragState(options = {}) {
    const {
        onDragStart,
        onDragMove,
        onDragEnd,
        componentId,
        initialStyle
    } = options

    const isDragging = ref(false)
    let dragState = null
    let rafTaskId = `drag-${componentId}`

    const startDrag = (e) => {
        isDragging.value = true

        const startX = e.clientX
        const startY = e.clientY

        dragState = {
            startX,
            startY,
            startTop: Number(initialStyle.top),
            startLeft: Number(initialStyle.left),
            hasMoved: false,
            startTime: performance.now(),
            moveCount: 0
        }

        componentStateManager.setActiveComponent(componentId)
        componentStateManager.getOrCreateState(componentId, initialStyle)

        onDragStart?.(e, dragState)
    }

    const onMove = (e) => {
        if (!isDragging.value || !dragState) return

        dragState.moveCount++

        const newPos = {
            top: e.clientY - dragState.startY + dragState.startTop,
            left: e.clientX - dragState.startX + dragState.startLeft
        }

        componentStateManager.updatePosition(componentId, newPos)

        rafScheduler.schedule(rafTaskId, (timestamp) => {
            onDragMove?.(e, newPos, timestamp, dragState)
            dragState.hasMoved = true
        })
    }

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
        endDrag
    }
}
