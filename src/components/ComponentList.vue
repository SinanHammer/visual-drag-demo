<template>
    <div class="component-list">
        <div
            v-for="(item, index) in componentList"
            :key="index"
            class="list"
            draggable="true"
            :data-index="index"
            :title="item.label"
            @dragstart="handleDragStart"
        >
            <span v-if="item.icon.substr(0,2) === 'el'" :class="item.icon"></span>
            <span v-else-if="item.icon === 'ditu' || item.icon === 'relitu' || item.icon === 'qianxi' || item.icon === 'xingzhengquhua'" class="label">{{ item.label }}</span>
            <span v-else class="iconfont" :class="'icon-' + item.icon"></span>
        </div>
    </div>
</template>

<script setup>
import componentList from '@/custom-component/component-list'

const handleDragStart = (e) => {
    e.dataTransfer.effectAllowed = 'copy'
    e.dataTransfer.setData('text/plain', e.target.closest('.list').dataset.index)
    e.dataTransfer.setData('index', e.target.closest('.list').dataset.index)
}
</script>

<style lang="scss" scoped>
.component-list {
    opacity: 1;
    height: 65%;
    padding: 8px;
    display: grid;
    position: relative;
    grid-gap: 10px 19px;
    grid-template-columns: repeat(auto-fill, 80px);
    grid-template-rows: repeat(auto-fill, 40px);
    transition: opacity .5s .5s;

    .list {
        width: 80px;
        height: 40px;
        border: 1px solid #ddd;
        cursor: grab;
        text-align: center;
        padding: 2px 5px;
        display: flex;
        align-items: center;
        justify-content: center;
        user-select: none;

        &:active {
            cursor: grabbing;
        }

        .iconfont {
            margin-right: 4px;
            font-size: 20px;
            pointer-events: none;
        }

        .icon-wenben,
        .icon-biaoge {
            font-size: 18px;
        }

        .icon-tupian {
            font-size: 16px;
        }

        .label {
            font-size: 11px;
            color: #666;
            line-height: 1.3;
            text-align: center;
            word-break: break-all;
            pointer-events: none;
        }
    }
}
</style>
