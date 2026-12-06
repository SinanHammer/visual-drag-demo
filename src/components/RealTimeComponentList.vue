<template>
    <div class="real-time-component-list">
        <div class="layer-header">
            <span>图层</span>
        </div>
        <div class="layer-body">
            <div
                v-for="(item, index) in reversedComponentData"
                :key="item.id"
                class="list"
                :class="{
                    actived: transformIndex(index) === curComponentIndex,
                    hidden: item.isHide,
                }"
                draggable="true"
                @dragstart="onDragStart($event, index)"
                @dragover.prevent="onDragOver($event, index)"
                @drop="onDrop($event, index)"
                @dragend="onDragEnd"
                @click="onClick(transformIndex(index))"
            >
                <span class="layer-icon iconfont" :class="'icon-' + item.icon"></span>
                <span class="layer-label">{{ item.label }}</span>
                <div class="icon-container">
                    <span
                        class="iconfont action-icon"
                        :class="item.isHide ? 'icon-yincang' : 'icon-xianshi'"
                        :title="item.isHide ? '显示' : '隐藏'"
                        @click.stop="toggleVisibility(transformIndex(index))"
                    ></span>
                    <span
                        class="iconfont action-icon"
                        :class="item.isLock ? 'icon-suo' : 'icon-jiesuo'"
                        :title="item.isLock ? '已锁定' : '未锁定'"
                        @click.stop="toggleLock(transformIndex(index))"
                    ></span>
                    <span
                        class="iconfont icon-shanchu action-icon"
                        title="删除"
                        @click.stop="deleteComponent(transformIndex(index))"
                    ></span>
                </div>
            </div>
            <div v-if="dragOverIndex !== null" class="drop-indicator" :style="dropIndicatorStyle"></div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useMainStore } from '@/store'
import { storeToRefs } from 'pinia'

const store = useMainStore()
const { componentData, curComponent, curComponentIndex } = storeToRefs(store)

// 反转列表以匹配 z-index（顶部 = 高 z-index）
const reversedComponentData = computed(() => {
    return [...componentData.value].reverse()
})

const transformIndex = (index) => {
    return componentData.value.length - 1 - index
}

// ==================== 拖拽排序 ====================
const dragIndex = ref(null)
const dragOverIndex = ref(null)

const dropIndicatorStyle = computed(() => {
    if (dragOverIndex.value === null) return {}
    return { top: `${dragOverIndex.value * 34 + 30}px` }
})

const onDragStart = (e, index) => {
    dragIndex.value = index
    e.dataTransfer.effectAllowed = 'move'
}

const onDragOver = (e, index) => {
    if (dragIndex.value === null) return
    dragOverIndex.value = index
}

const onDrop = (e, index) => {
    if (dragIndex.value === null || dragIndex.value === index) {
        dragOverIndex.value = null
        return
    }

    // 转换为 componentData 真实索引
    const fromRealIndex = transformIndex(dragIndex.value)
    const toRealIndex = transformIndex(index)

    // 通过 recordSnapshot 记录重排操作
    store.recordSnapshot(draft => {
        const [moved] = draft.splice(fromRealIndex, 1)
        draft.splice(toRealIndex, 0, moved)
    }, '调整图层顺序')

    // 更新当前选中组件索引
    if (curComponentIndex.value === fromRealIndex) {
        store.setCurComponent({ component: componentData.value[toRealIndex], index: toRealIndex })
    }

    dragIndex.value = null
    dragOverIndex.value = null
}

const onDragEnd = () => {
    dragIndex.value = null
    dragOverIndex.value = null
}

// ==================== 可见性切换 ====================
const toggleVisibility = (index) => {
    const component = componentData.value[index]
    if (!component) return

    store.recordSnapshot(draft => {
        draft[index].isHide = !draft[index].isHide
    }, component.isHide ? '显示组件' : '隐藏组件')
}

// ==================== 锁定切换 ====================
const toggleLock = (index) => {
    const component = componentData.value[index]
    if (!component) return

    store.recordSnapshot(draft => {
        draft[index].isLock = !draft[index].isLock
    }, component.isLock ? '解锁组件' : '锁定组件')
}

// ==================== 其他操作 ====================
const onClick = (index) => {
    if (!store.rightList) {
        store.isShowRightList()
    }
    setCurComponent(index)
}

const deleteComponent = (index) => {
    setTimeout(() => {
        store.deleteComponent(index)
    })
}

const setCurComponent = (index) => {
    store.setCurComponent({ component: componentData.value[index], index })
}
</script>

<style lang="scss" scoped>
.real-time-component-list {
    height: 100%;
    display: flex;
    flex-direction: column;

    .layer-header {
        height: 30px;
        line-height: 30px;
        padding: 0 10px;
        font-size: 12px;
        font-weight: bold;
        color: var(--ed-text-1);
        border-bottom: 1px solid var(--ed-border);
        flex-shrink: 0;
    }

    .layer-body {
        flex: 1;
        overflow-y: auto;
        position: relative;
    }

    .list {
        height: 34px;
        cursor: grab;
        color: var(--ed-text-1);
        display: flex;
        align-items: center;
        font-size: 12px;
        padding: 0 10px;
        position: relative;
        user-select: none;
        transition: background-color 0.15s;

        &:active {
            cursor: grabbing;
        }

        &:hover {
            background-color: var(--ed-bg-elevated);

            .icon-container {
                display: flex;
            }
        }

        &.hidden {
            opacity: 0.5;

            .layer-label {
                text-decoration: line-through;
            }
        }

        .layer-icon {
            margin-right: 6px;
            font-size: 14px;
            flex-shrink: 0;
        }

        .layer-label {
            flex: 1;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .icon-container {
            position: absolute;
            right: 8px;
            display: none;
            align-items: center;
            gap: 4px;

            .action-icon {
                cursor: pointer;
                font-size: 14px;
                padding: 2px;
                border-radius: 2px;

                &:hover {
                    background-color: var(--ed-accent-weak);
                }
            }
        }
    }

    .actived {
        background: var(--actived-bg-color);
        color: var(--actived-text-color);
    }

    .drop-indicator {
        position: absolute;
        left: 0;
        right: 0;
        height: 2px;
        background: var(--actived-text-color);
        pointer-events: none;
        z-index: 10;
    }
}
</style>
