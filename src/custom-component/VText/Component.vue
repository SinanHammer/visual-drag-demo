<!-- eslint-disable vue/no-v-html -->
<template>
    <div
        v-if="editMode == 'edit'"
        class="v-text"
        @keydown="handleKeydown"
        @keyup="handleKeyup"
    >
        <!-- tabindex >= 0 使得双击时聚焦该元素 -->
        <div
            ref="text"
            :contenteditable="canEdit"
            :class="{ 'can-edit': canEdit }"
            tabindex="0"
            :style="{ verticalAlign: element.style.verticalAlign, padding:element.style.padding + 'px' }"
            @dblclick="setEdit"
            @paste="clearStyle"
            @mousedown="handleMousedown"
            @blur="handleBlur"
            @input="handleInput"
            v-html="sanitizedPropValue"
        ></div>
    </div>
    <div v-else class="v-text preview">
        <div
            :style="{ verticalAlign: element.style.verticalAlign, padding:element.style.padding + 'px' }"
            v-html="sanitizedPropValue"
        ></div>
    </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useMainStore } from '@/store'
import { keycodes } from '@/utils/shortcutKey.js'
import sendRequest from '@/utils/request'
import { sanitizeHtml } from '@/utils/sanitizeHtml.js'
import { useOnEvent } from '../common/useOnEvent'
import eventBus from '@/utils/eventBus'

const props = defineProps({
    propValue: {
        type: String,
        required: true,
        default: '',
    },
    request: {
        type: Object,
        default: () => ({}),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
    linkage: {
        type: Object,
        default: () => ({}),
    },
})

const emit = defineEmits(['input'])

const store = useMainStore()
const { editMode, curComponent } = storeToRefs(store)

const text = ref(null)
const canEdit = ref(false)
const ctrlKey = 17
const isCtrlDown = ref(false)
const cancelRequest = ref(null)

// 渲染前净化：存量数据与编辑内容统一走单一信任边界
const sanitizedPropValue = computed(() => sanitizeHtml(props.element.propValue))

// 使用 OnEvent 组合式函数
useOnEvent(props)

const onComponentClick = () => {
    if (curComponent.value?.id !== props.element.id) {
        canEdit.value = false
    }
}

const handleInput = (e) => {
    emit('input', props.element, sanitizeHtml(e.target.innerHTML))
}

const handleKeydown = (e) => {
    // 阻止冒泡，防止触发复制、粘贴组件操作
    canEdit.value && e.stopPropagation()
    if (e.keyCode == ctrlKey) {
        isCtrlDown.value = true
    } else if (isCtrlDown.value && canEdit.value && keycodes.includes(e.keyCode)) {
        e.stopPropagation()
    } else if (e.keyCode == 46) { // deleteKey
        e.stopPropagation()
    }
}

const handleKeyup = (e) => {
    // 阻止冒泡，防止触发复制、粘贴组件操作
    canEdit.value && e.stopPropagation()
    if (e.keyCode == ctrlKey) {
        isCtrlDown.value = false
    }
}

const handleMousedown = (e) => {
    if (canEdit.value) {
        e.stopPropagation()
    }
}

const clearStyle = (e) => {
    e.preventDefault()
    const clp = e.clipboardData
    const textContent = clp.getData('text/plain') || ''
    if (textContent !== '') {
        document.execCommand('insertText', false, textContent)
    }

    emit('input', props.element, sanitizeHtml(e.target.innerHTML))
}

const handleBlur = (e) => {
    const html = sanitizeHtml(e.target.innerHTML)
    if (html !== '') {
        props.element.propValue = html
    } else {
        props.element.propValue = ''
        nextTick(() => {
            props.element.propValue = '&nbsp;'
        })
    }
    canEdit.value = false
}

const setEdit = () => {
    if (props.element.isLock) return

    canEdit.value = true
    // 全选
    selectText(text.value)
}

const selectText = (element) => {
    const selection = window.getSelection()
    const range = document.createRange()
    range.selectNodeContents(element)
    selection.removeAllRanges()
    selection.addRange(range)
}

// 注意，修改时接口属性时不会发数据，在预览时才会发
// 如果要在修改接口属性的同时发请求，需要 watch 一下 request 的属性
if (props.request) {
    // 第二个参数是要修改数据的父对象，第三个参数是修改数据的 key，第四个数据修改数据的类型
    cancelRequest.value = sendRequest(props.request, props.element, 'propValue', 'string')
}

eventBus.on('componentClick', onComponentClick)

onBeforeUnmount(() => {
    // 组件销毁时取消请求
    props.request && cancelRequest.value()
    eventBus.off('componentClick', onComponentClick)
})
</script>

<style lang="scss" scoped>
.v-text {
    width: 100%;
    height: 100%;
    display: table;

    div {
        display: table-cell;
        width: 100%;
        height: 100%;
        outline: none;
        word-break: break-all;
        padding: 4px;
    }

    .can-edit {
        cursor: text;
        height: 100%;
    }
}

.preview {
    user-select: none;
}
</style>
