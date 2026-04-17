<template>
    <div
        class="shape"
        :class="{ active, dragging: isDragging }"
        :data-component-id="element.id"
        @click="selectCurComponent"
        @mousedown="handleMouseDownOnShape"
    >
        <span v-show="isActive() && !isDragging" class="iconfont icon-xiangyouxuanzhuan" @mousedown="handleRotate"></span>
        <span v-show="element.isLock && !isDragging" class="iconfont icon-suo"></span>
        <div
            v-for="item in (isActive() && !isDragging ? getPointList() : [])"
            :key="item"
            class="shape-point"
            :style="getPointStyle(item)"
            @mousedown="handleMouseDownOnPoint(item, $event)"
        >
        </div>
        <slot></slot>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import eventBus from '@/utils/eventBus'
import runAnimation from '@/utils/runAnimation'
import { useMainStore } from '@/store'
import { storeToRefs } from 'pinia'
import calculateComponentPositonAndSize from '@/utils/calculateComponentPositonAndSize'
import { mod360 } from '@/utils/translate'
import { isPreventDrop } from '@/utils/utils'
import { MoveCommand, ResizeCommand, RotateCommand } from '@/utils/history'
import { useDragState } from '@/composables/useDragState'

const props = defineProps({
    active: {
        type: Boolean,
        default: false,
    },
    element: {
        required: true,
        type: Object,
        default: () => {},
    },
    defaultStyle: {
        required: true,
        type: Object,
        default: () => {},
    },
    index: {
        required: true,
        type: [Number, String],
        default: 0,
    },
})

const store = useMainStore()
const { curComponent, editor, showRight } = storeToRefs(store)

const pointList = ['lt', 't', 'rt', 'r', 'rb', 'b', 'lb', 'l']
const pointList2 = ['r', 'l']
const initialAngle = {
    lt: 0,
    t: 45,
    rt: 90,
    r: 135,
    rb: 180,
    b: 225,
    lb: 270,
    l: 315,
}
const angleToCursor = [
    { start: 338, end: 23, cursor: 'nw' },
    { start: 23, end: 68, cursor: 'n' },
    { start: 68, end: 113, cursor: 'ne' },
    { start: 113, end: 158, cursor: 'e' },
    { start: 158, end: 203, cursor: 'se' },
    { start: 203, end: 248, cursor: 's' },
    { start: 248, end: 293, cursor: 'sw' },
    { start: 293, end: 338, cursor: 'w' },
]
const cursors = ref({})

const getPointList = () => {
    return props.element.component === 'line-shape' ? pointList2 : pointList
}

const isActive = () => {
    return props.active && !props.element.isLock
}

const {
    isDragging,
    startDrag: handleDragStart,
    onMove: handleDragMove,
    endDrag: handleDragEnd
} = useDragState({
    componentId: props.element.id,
    initialStyle: props.defaultStyle,

    onDragStart: (e, state) => {
        store.setInEditorStatus(true)
        store.setClickComponentStatus(true)
        store.setCurComponent({ component: props.element, index: props.index })

        if (props.element.isLock) return false
        cursors.value = getCursor()
    },

    onDragMove: (e, newPos, timestamp, dragState) => {
        const shapeEl = document.querySelector(`[data-component-id="${props.element.id}"]`)
        if (shapeEl) {
            const offsetX = e.clientX - dragState.startX
            const offsetY = e.clientY - dragState.startY
            shapeEl.style.transform = `translate(${offsetX}px, ${offsetY}px)`
        }

        nextTick(() => {
            eventBus.emit('move',
                e.clientY - dragState.startY > 0,
                e.clientX - dragState.startX > 0
            )
        })
    },

    onDragEnd: (e, finalStyle, dragState) => {
        const shapeEl = document.querySelector(`[data-component-id="${props.element.id}"]`)
        if (shapeEl) {
            shapeEl.style.transform = ''
        }

        if (finalStyle) {
            store.setShapeStyle(finalStyle)
        }

        const command = new MoveCommand({
            componentId: props.element.id,
            prevTop: dragState.startTop,
            prevLeft: dragState.startLeft,
            newTop: finalStyle?.top ?? dragState.startTop,
            newLeft: finalStyle?.left ?? dragState.startLeft,
        })
        store.recordSnapshot(command)

        eventBus.emit('unmove')
    }
})

const handleRotate = (e) => {
    store.setClickComponentStatus(true)
    e.preventDefault()
    e.stopPropagation()

    const pos = { ...props.defaultStyle }
    const startY = e.clientY
    const startX = e.clientX
    const startRotate = pos.rotate

    const rect = e.currentTarget.closest('.shape').getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2

    const rotateDegreeBefore = Math.atan2(startY - centerY, startX - centerX) / (Math.PI / 180)

    let hasMove = false
    let rafId = null

    const move = (moveEvent) => {
        hasMove = true
        const curX = moveEvent.clientX
        const curY = moveEvent.clientY
        const rotateDegreeAfter = Math.atan2(curY - centerY, curX - centerX) / (Math.PI / 180)
        pos.rotate = startRotate + rotateDegreeAfter - rotateDegreeBefore

        if (!rafId) {
            rafId = requestAnimationFrame(() => {
                rafId = null
                store.setShapeStyle(pos)
            })
        }
    }

    const up = () => {
        if (rafId) {
            cancelAnimationFrame(rafId)
            rafId = null
        }

        if (hasMove) {
            const command = new RotateCommand({
                componentId: props.element.id,
                prevRotate: startRotate,
                newRotate: pos.rotate,
            })
            store.recordSnapshot(command)
        }
        document.removeEventListener('mousemove', move)
        document.removeEventListener('mouseup', up)
        cursors.value = getCursor()
    }

    document.addEventListener('mousemove', move)
    document.addEventListener('mouseup', up)
}

const getPointStyle = (point) => {
    const { width, height } = props.defaultStyle
    const hasT = /t/.test(point)
    const hasB = /b/.test(point)
    const hasL = /l/.test(point)
    const hasR = /r/.test(point)
    let newLeft = 0
    let newTop = 0

    if (point.length === 2) {
        newLeft = hasL ? 0 : width
        newTop = hasT ? 0 : height
    } else {
        if (hasT || hasB) {
            newLeft = width / 2
            newTop = hasT ? 0 : height
        }

        if (hasL || hasR) {
            newLeft = hasL ? 0 : width
            newTop = Math.floor(height / 2)
        }
    }

    const style = {
        marginLeft: '-4px',
        marginTop: '-4px',
        left: `${newLeft}px`,
        top: `${newTop}px`,
        cursor: cursors.value[point],
    }

    return style
}

const getCursor = () => {
    const rotate = mod360(curComponent.value.style.rotate)
    const result = {}
    let lastMatchIndex = -1

    pointList.forEach(point => {
        const angle = mod360(initialAngle[point] + rotate)
        const len = angleToCursor.length
        // eslint-disable-next-line no-constant-condition
        while (true) {
            lastMatchIndex = (lastMatchIndex + 1) % len
            const angleLimit = angleToCursor[lastMatchIndex]
            if (angle < 23 || angle >= 338) {
                result[point] = 'nw-resize'

                return
            }

            if (angleLimit.start <= angle && angle < angleLimit.end) {
                result[point] = angleLimit.cursor + '-resize'

                return
            }
        }
    })

    return result
}

const handleMouseDownOnShape = (e) => {
    nextTick(() => eventBus.emit('componentClick'))

    store.setInEditorStatus(true)
    store.setClickComponentStatus(true)
    if (isPreventDrop(props.element.component)) {
        e.preventDefault()
    }

    e.stopPropagation()
    handleDragStart(e)

    if (props.element.isLock) return

    const onMouseUp = (upEvent) => {
        handleDragEnd(upEvent)
        document.removeEventListener('mousemove', handleDragMove)
        document.removeEventListener('mouseup', onMouseUp)
    }

    document.addEventListener('mousemove', handleDragMove)
    document.addEventListener('mouseup', onMouseUp)
}

const selectCurComponent = (e) => {
    e.stopPropagation()
    e.preventDefault()
    store.hideContextMenu()
    if (!store.rightList) {
        store.isShowRightList()
    }
}

const handleMouseDownOnPoint = (point, e) => {
    store.setInEditorStatus(true)
    store.setClickComponentStatus(true)
    e.stopPropagation()
    e.preventDefault()

    const style = { ...props.defaultStyle }
    const prevStyle = { ...props.defaultStyle }

    const proportion = style.width / style.height

    const center = {
        x: style.left + style.width / 2,
        y: style.top + style.height / 2,
    }

    const editorRectInfo = editor.value.getBoundingClientRect()

    const pointRect = e.target.getBoundingClientRect()
    const curPoint = {
        x: Math.round(pointRect.left - editorRectInfo.left + e.target.offsetWidth / 2),
        y: Math.round(pointRect.top - editorRectInfo.top + e.target.offsetHeight / 2),
    }

    const symmetricPoint = {
        x: center.x - (curPoint.x - center.x),
        y: center.y - (curPoint.y - center.y),
    }

    let needSave = false
    let isFirst = true
    let rafId = null

    const needLockProportion = isNeedLockProportion()
    const move = (moveEvent) => {
        if (isFirst) {
            isFirst = false
            return
        }

        needSave = true
        const curPositon = {
            x: moveEvent.clientX - Math.round(editorRectInfo.left),
            y: moveEvent.clientY - Math.round(editorRectInfo.top),
        }

        calculateComponentPositonAndSize(point, style, curPositon, proportion, needLockProportion, {
            center,
            curPoint,
            symmetricPoint,
        })

        if (!rafId) {
            rafId = requestAnimationFrame(() => {
                rafId = null
                store.setShapeStyle(style)
            })
        }
    }

    const up = () => {
        if (rafId) {
            cancelAnimationFrame(rafId)
            rafId = null
        }

        document.removeEventListener('mousemove', move)
        document.removeEventListener('mouseup', up)
        if (needSave) {
            const command = new ResizeCommand({
                componentId: props.element.id,
                prevWidth: prevStyle.width,
                prevHeight: prevStyle.height,
                prevTop: prevStyle.top,
                prevLeft: prevStyle.left,
                newWidth: style.width,
                newHeight: style.height,
                newTop: style.top,
                newLeft: style.left,
            })
            store.recordSnapshot(command)
        }
    }

    document.addEventListener('mousemove', move)
    document.addEventListener('mouseup', up)
}

const isNeedLockProportion = () => {
    if (props.element.component != 'Group') return false
    const ratates = [0, 90, 180, 360]
    for (const component of props.element.propValue) {
        if (!ratates.includes(mod360(parseInt(component.style.rotate)))) {
            return true
        }
    }

    return false
}

onMounted(() => {
    if (curComponent.value) {
        cursors.value = getCursor()
    }
    eventBus.on('runAnimation', () => {
        if (props.element == curComponent.value) {
            runAnimation(e.currentTarget.closest('.shape'), curComponent.value.animations)
        }
    })
    eventBus.on('stopAnimation', () => {
        e.currentTarget.closest('.shape').classList.remove('animated', 'infinite')
    })
})
</script>

<style lang="scss" scoped>
.shape {
    position: absolute;
    will-change: transform;
    contain: layout paint;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;

    &:hover {
        cursor: move;
    }

    &.dragging {
        pointer-events: none;
        z-index: 1000;
    }
}

.active {
    outline: 1px solid #70c0ff;
    user-select: none;
}

.shape-point {
    position: absolute;
    background: #fff;
    border: 1px solid #59c7f9;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    z-index: 1;
    will-change: transform;
}

.icon-xiangyouxuanzhuan {
    position: absolute;
    top: -34px;
    left: 50%;
    transform: translateX(-50%);
    cursor: grab;
    color: #59c7f9;
    font-size: 20px;
    font-weight: 600;

    &:active {
        cursor: grabbing;
    }
}

.icon-suo {
    position: absolute;
    top: 0;
    right: 0;
}
</style>
