<template>
    <div class="component-list">
        <div
            v-for="(group, gIdx) in componentGroups"
            :key="gIdx"
            class="component-group"
        >
            <div class="group-header" @click="toggleGroup(gIdx)">
                <span class="group-title">{{ group.title }}</span>
                <span class="group-arrow" :class="{ collapsed: group.collapsed }">&#9662;</span>
            </div>
            <div v-show="!group.collapsed" class="group-items">
                <div
                    v-for="item in group.items"
                    :key="item.component"
                    class="component-card"
                    draggable="true"
                    :data-index="item.originalIndex"
                    :title="item.label"
                    @dragstart="handleDragStart"
                >
                    <!-- SVG 图标：开发者静态数据，经 sanitizeHtml 净化后渲染 -->
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <span v-if="svgIcons[item.component]" class="card-icon" v-html="getIcon(item)"></span>
                    <span v-else class="card-icon iconfont" :class="'icon-' + item.icon"></span>
                    <span class="card-label">{{ item.label }}</span>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import componentList from '@/custom-component/component-list'
import { sanitizeHtml } from '@/utils/sanitizeHtml.js'

// 按类别分组
const basicComponents = ['VText', 'VButton', 'Picture', 'VTable', 'VChart']
const shapeComponents = ['RectShape', 'CircleShape', 'LineShape', 'SVGStar', 'SVGTriangle']
const gisComponents = ['VMap', 'VHeatmap', 'VFlowMap', 'VAdminMap', 'VTimeline']
const screenComponents = ['VScrollTable', 'VTimer', 'VCarousel', 'VIFrame', 'VVideo']

function categorize(list) {
    const withIndex = list.map((item, i) => ({ ...item, originalIndex: i }))
    return {
        basic: withIndex.filter(item => basicComponents.includes(item.component)),
        shape: withIndex.filter(item => shapeComponents.includes(item.component)),
        gis: withIndex.filter(item => gisComponents.includes(item.component)),
        screen: withIndex.filter(item => screenComponents.includes(item.component)),
    }
}

const categorized = categorize(componentList)

const componentGroups = reactive([
    { title: '基础组件', items: categorized.basic, collapsed: false },
    { title: '图形组件', items: categorized.shape, collapsed: false },
    { title: 'GIS 组件', items: categorized.gis, collapsed: false },
    { title: '大屏组件', items: categorized.screen, collapsed: false },
])

const toggleGroup = (index) => {
    componentGroups[index].collapsed = !componentGroups[index].collapsed
}

// SVG 图标映射（解决 GIS 组件缺失 iconfont 的问题）
const svgIcons = {
    VText: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>',
    VButton: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="18" height="10" rx="3"/><path d="M8 12h8"/></svg>',
    Picture: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
    VTable: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>',
    VChart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
    RectShape: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="1"/></svg>',
    CircleShape: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg>',
    LineShape: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12h16"/></svg>',
    SVGStar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
    SVGTriangle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3L2 21h20L12 3z"/></svg>',
    VMap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16M16 6v16"/></svg>',
    VHeatmap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6" opacity="0.5"/><circle cx="12" cy="12" r="9" opacity="0.25"/><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z" opacity="0.15"/></svg>',
    VFlowMap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 12h10" stroke-dasharray="2 2"/><path d="M15 9l4 3-4 3"/></svg>',
    VAdminMap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3h18v18H3z"/><path d="M3 12h8v9M11 3v9M11 8h10M17 3v18"/></svg>',
    VTimeline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
}

const getIcon = (item) => sanitizeHtml(svgIcons[item.component])

const handleDragStart = (e) => {
    const card = e.target.closest('.component-card')
    e.dataTransfer.effectAllowed = 'copy'
    e.dataTransfer.setData('text/plain', card.dataset.index)
    e.dataTransfer.setData('index', card.dataset.index)
}
</script>

<style lang="scss" scoped>
.component-list {
    height: 65%;
    overflow-y: auto;
    padding: 4px 0;

    &::-webkit-scrollbar {
        width: 4px;
    }

    &::-webkit-scrollbar-thumb {
        background: var(--ed-border);
        border-radius: 2px;
    }
}

.component-group {
    margin-bottom: 4px;

    .group-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 12px;
        cursor: pointer;
        user-select: none;

        &:hover {
            background: var(--ed-bg-elevated);
        }

        .group-title {
            font-size: var(--section-header-font, 12px);
            color: var(--section-header-color, #909399);
            font-weight: 600;
            letter-spacing: 0.5px;
        }

        .group-arrow {
            font-size: 10px;
            color: var(--ed-text-3);
            transition: transform 0.2s;

            &.collapsed {
                transform: rotate(-90deg);
            }
        }
    }

    .group-items {
        display: flex;
        flex-wrap: wrap;
        padding: 4px 8px 8px;
        gap: 8px;
    }
}

.component-card {
    width: 76px;
    height: 64px;
    border: 1px solid var(--component-card-border, #e8eaed);
    border-radius: var(--card-border-radius, 6px);
    background: var(--component-card-bg, #fafbfc);
    cursor: grab;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    user-select: none;
    transition: all 0.2s ease;

    &:hover {
        border-color: var(--card-hover-border, #409eff);
        box-shadow: var(--card-hover-shadow, 0 2px 8px rgb(64, 158, 255, 0.15));
        background: var(--ed-bg-elevated);
        transform: translateY(-1px);
    }

    &:active {
        cursor: grabbing;
        transform: scale(0.95);
        box-shadow: none;
    }

    .card-icon {
        width: 22px;
        height: 22px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--ed-text-2);
        pointer-events: none;

        :deep(svg) {
            width: 100%;
            height: 100%;
        }

        // iconfont fallback 类直接落在 .card-icon 上（:class 绑定），需匹配同元素而非后代
        &.iconfont {
            font-size: 20px;
        }
    }

    .card-label {
        font-size: 11px;
        color: var(--ed-text-2);
        line-height: 1;
        text-align: center;
        pointer-events: none;
        max-width: 70px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
}
</style>
