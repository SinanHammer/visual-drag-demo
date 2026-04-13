<template>
    <div class="mark-line">
        <div
            v-for="line in lines"
            v-show="lineStatus[line] || false"
            :key="line"
            :ref="setItemRef"
            class="line"
            :class="line.includes('x')? 'xline' : 'yline'"
        ></div>
    </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import eventBus from '@/utils/eventBus'
import { useMainStore } from '@/store'
import { storeToRefs } from 'pinia'
import { getComponentRotatedStyle } from '@/utils/style'

const store = useMainStore()
const { curComponent, componentData } = storeToRefs(store)

const lines = ['xt', 'xc', 'xb', 'yl', 'yc', 'yr'] // 分别对应三条横线和三条竖线
const diff = 3 // 相距 dff 像素将自动吸附
const lineStatus = reactive({
    xt: false,
    xc: false,
    xb: false,
    yl: false,
    yc: false,
    yr: false,
})

// 使用 Map 存储多个 ref
const lineRefs = new Map()

const setItemRef = (el) => {
    if (el) {
        // 从 DOM 元素获取 line 名称
        const lineClass = el.className.split(' ').find(c => ['xt', 'xc', 'xb', 'yl', 'yc', 'yr'].includes(c))
        if (lineClass) {
            lineRefs.set(lineClass, el)
        }
    }
}

const hideLine = () => {
    Object.keys(lineStatus).forEach(line => {
        lineStatus[line] = false
    })
}

const showLine = (isDownward, isRightward) => {
    if (!curComponent.value) return
    const components = componentData.value
    const curComponentStyle = getComponentRotatedStyle(curComponent.value.style)
    const curComponentHalfwidth = curComponentStyle.width / 2
    const curComponentHalfHeight = curComponentStyle.height / 2

    hideLine()
    components.forEach(component => {
        if (component == curComponent.value) return
        const componentStyle = getComponentRotatedStyle(component.style)
        const { top, left, bottom, right } = componentStyle
        const componentHalfwidth = componentStyle.width / 2
        const componentHalfHeight = componentStyle.height / 2

        const conditions = {
            top: [
                {
                    isNearly: isNearly(curComponentStyle.top, top),
                    lineNode: lineRefs.get('xt'), // xt
                    line: 'xt',
                    dragShift: top,
                    lineShift: top,
                },
                {
                    isNearly: isNearly(curComponentStyle.bottom, top),
                    lineNode: lineRefs.get('xt'), // xt
                    line: 'xt',
                    dragShift: top - curComponentStyle.height,
                    lineShift: top,
                },
                {
                    // 组件与拖拽节点的中间是否对齐
                    isNearly: isNearly(curComponentStyle.top + curComponentHalfHeight, top + componentHalfHeight),
                    lineNode: lineRefs.get('xc'), // xc
                    line: 'xc',
                    dragShift: top + componentHalfHeight - curComponentHalfHeight,
                    lineShift: top + componentHalfHeight,
                },
                {
                    isNearly: isNearly(curComponentStyle.top, bottom),
                    lineNode: lineRefs.get('xb'), // xb
                    line: 'xb',
                    dragShift: bottom,
                    lineShift: bottom,
                },
                {
                    isNearly: isNearly(curComponentStyle.bottom, bottom),
                    lineNode: lineRefs.get('xb'), // xb
                    line: 'xb',
                    dragShift: bottom - curComponentStyle.height,
                    lineShift: bottom,
                },
            ],
            left: [
                {
                    isNearly: isNearly(curComponentStyle.left, left),
                    lineNode: lineRefs.get('yl'), // yl
                    line: 'yl',
                    dragShift: left,
                    lineShift: left,
                },
                {
                    isNearly: isNearly(curComponentStyle.right, left),
                    lineNode: lineRefs.get('yl'), // yl
                    line: 'yl',
                    dragShift: left - curComponentStyle.width,
                    lineShift: left,
                },
                {
                    // 组件与拖拽节点的中间是否对齐
                    isNearly: isNearly(curComponentStyle.left + curComponentHalfwidth, left + componentHalfwidth),
                    lineNode: lineRefs.get('yc'), // yc
                    line: 'yc',
                    dragShift: left + componentHalfwidth - curComponentHalfwidth,
                    lineShift: left + componentHalfwidth,
                },
                {
                    isNearly: isNearly(curComponentStyle.left, right),
                    lineNode: lineRefs.get('yr'), // yr
                    line: 'yr',
                    dragShift: right,
                    lineShift: right,
                },
                {
                    isNearly: isNearly(curComponentStyle.right, right),
                    lineNode: lineRefs.get('yr'), // yr
                    line: 'yr',
                    dragShift: right - curComponentStyle.width,
                    lineShift: right,
                },
            ],
        }

        const needToShow = []
        const { rotate } = curComponent.value.style
        Object.keys(conditions).forEach(key => {
            // 遍历符合的条件并处理
            conditions[key].forEach((condition) => {
                if (!condition.isNearly) return
                if (!condition.lineNode) return
                // 修改当前组件位移
                store.setShapeSingleStyle({
                    key,
                    value: rotate != 0 ? translatecurComponentShift(key, condition, curComponentStyle) : condition.dragShift,
                })

                condition.lineNode.style[key] = `${condition.lineShift}px`
                needToShow.push(condition.line)
            })
        })

        // 同一方向上同时显示三条线可能不太美观，因此才有了这个解决方案
        // 同一方向上的线只显示一条，例如多条横条只显示一条横线
        if (needToShow.length) {
            chooseTheTureLine(needToShow, isDownward, isRightward)
        }
    })
}

const translatecurComponentShift = (key, condition, curComponentStyle) => {
    const { width, height } = curComponent.value.style
    if (key == 'top') {
        return Math.round(condition.dragShift - (height - curComponentStyle.height) / 2)
    }

    return Math.round(condition.dragShift - (width - curComponentStyle.width) / 2)
}

const chooseTheTureLine = (needToShow, isDownward, isRightward) => {
    // 如果鼠标向右移动 则按从右到左的顺序显示竖线 否则按相反顺序显示
    // 如果鼠标向下移动 则按从下到上的顺序显示横线 否则按相反顺序显示
    if (isRightward) {
        if (needToShow.includes('yr')) {
            lineStatus.yr = true
        } else if (needToShow.includes('yc')) {
            lineStatus.yc = true
        } else if (needToShow.includes('yl')) {
            lineStatus.yl = true
        }
    } else {
        // eslint-disable-next-line no-lonely-if
        if (needToShow.includes('yl')) {
            lineStatus.yl = true
        } else if (needToShow.includes('yc')) {
            lineStatus.yc = true
        } else if (needToShow.includes('yr')) {
            lineStatus.yr = true
        }
    }

    if (isDownward) {
        if (needToShow.includes('xb')) {
            lineStatus.xb = true
        } else if (needToShow.includes('xc')) {
            lineStatus.xc = true
        } else if (needToShow.includes('xt')) {
            lineStatus.xt = true
        }
    } else {
        // eslint-disable-next-line no-lonely-if
        if (needToShow.includes('xt')) {
            lineStatus.xt = true
        } else if (needToShow.includes('xc')) {
            lineStatus.xc = true
        } else if (needToShow.includes('xb')) {
            lineStatus.xb = true
        }
    }
}

const isNearly = (dragValue, targetValue) => {
    return Math.abs(dragValue - targetValue) <= diff
}

let lastShowTime = 0
const THROTTLE_INTERVAL = 16 // 约 60fps

onMounted(() => {
    eventBus.on('move', (isDownward, isRightward) => {
        const now = performance.now()
        if (now - lastShowTime >= THROTTLE_INTERVAL) {
            lastShowTime = now
            showLine(isDownward, isRightward)
        }
    })

    eventBus.on('unmove', () => {
        hideLine()
        lastShowTime = 0
    })
})
</script>

<style lang="scss" scoped>
.mark-line {
    height: 100%;
}

.line {
    background: #59c7f9;
    position: absolute;
    z-index: 1000;
}

.xline {
    width: 100%;
    height: 1px;
}

.yline {
    width: 1px;
    height: 100%;
}
</style>
