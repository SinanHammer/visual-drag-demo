<template>
    <div v-show="menuShow" class="contextmenu" :style="{ top: menuTop + 'px', left: menuLeft + 'px' }">
        <ul @mouseup="handleMouseUp">
            <template v-if="curComponent">
                <template v-if="!curComponent.isLock">
                    <li @click="copy">复制</li>
                    <li @click="paste">粘贴</li>
                    <li @click="cut">剪切</li>
                    <li @click="deleteComponent">删除</li>
                    <li @click="lock">锁定</li>
                    <li @click="topComponent">置顶</li>
                    <li @click="bottomComponent">置底</li>
                    <li @click="upComponent">上移</li>
                    <li @click="downComponent">下移</li>
                </template>
                <li v-else @click="unlock">解锁</li>
            </template>
            <li v-else @click="paste">粘贴</li>
        </ul>
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { useMainStore } from '@/store'
import { storeToRefs } from 'pinia'
import { DeleteCommand, LayerCommand, AddCommand } from '@/utils/history'
import { deepCopy } from '@/utils/utils'
import generateID from '@/utils/generateID'

const store = useMainStore()
const { menuTop, menuLeft, menuShow, curComponent, curComponentIndex, componentData } = storeToRefs(store)

const copyData = ref(null)

const lock = () => {
    store.lock()
}

const unlock = () => {
    store.unlock()
}

// 点击菜单时不取消当前组件的选中状态
const handleMouseUp = () => {
    store.setClickComponentStatus(true)
}

const cut = () => {
    store.cut()
}

const copy = () => {
    store.copy()
}

const deepCopyHelper = (data) => {
    const result = deepCopy(data)
    result.id = generateID()
    if (result.component === 'Group') {
        result.propValue.forEach((component, i) => {
            result.propValue[i] = deepCopyHelper(component)
        })
    }
    return result
}

const paste = () => {
    const copyDataValue = store.copyData
    if (!copyDataValue) return
    
    const data = deepCopyHelper(copyDataValue.data)
    data.style.top = menuTop.value
    data.style.left = menuLeft.value
    
    const command = new AddCommand({
        component: data,
        index: undefined,
    })
    store.recordSnapshot(command)
}

const deleteComponent = () => {
    if (!curComponent.value) return
    
    const command = new DeleteCommand({
        componentId: curComponent.value.id,
        component: curComponent.value,
        index: curComponentIndex.value,
    })
    store.recordSnapshot(command)
}

const upComponent = () => {
    if (!curComponent.value || curComponentIndex.value >= componentData.value.length - 1) return
    
    const command = new LayerCommand({
        componentId: curComponent.value.id,
        action: 'up',
        prevIndex: curComponentIndex.value,
        newIndex: curComponentIndex.value + 1,
    })
    store.recordSnapshot(command)
}

const downComponent = () => {
    if (!curComponent.value || curComponentIndex.value <= 0) return
    
    const command = new LayerCommand({
        componentId: curComponent.value.id,
        action: 'down',
        prevIndex: curComponentIndex.value,
        newIndex: curComponentIndex.value - 1,
    })
    store.recordSnapshot(command)
}

const topComponent = () => {
    if (!curComponent.value || curComponentIndex.value >= componentData.value.length - 1) return
    
    const command = new LayerCommand({
        componentId: curComponent.value.id,
        action: 'top',
        prevIndex: curComponentIndex.value,
        newIndex: componentData.value.length - 1,
    })
    store.recordSnapshot(command)
}

const bottomComponent = () => {
    if (!curComponent.value || curComponentIndex.value <= 0) return
    
    const command = new LayerCommand({
        componentId: curComponent.value.id,
        action: 'bottom',
        prevIndex: curComponentIndex.value,
        newIndex: 0,
    })
    store.recordSnapshot(command)
}
</script>

<style lang="scss" scoped>
.contextmenu {
    position: absolute;
    z-index: 1000;

    ul {
        border: 1px solid #e4e7ed;
        border-radius: 4px;
        background-color: #fff;
        box-shadow: 0 2px 12px 0 rgba(0, 0, 0, .1);
        box-sizing: border-box;
        margin: 5px 0;
        padding: 6px 0;

        li {
            font-size: 14px;
            padding: 0 20px;
            position: relative;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            color: #606266;
            height: 34px;
            line-height: 34px;
            box-sizing: border-box;
            cursor: pointer;

            &:hover {
                background-color: #f5f7fa;
            }
        }
    }
}
</style>
