import { useMainStore } from '@/store'
import eventBus from '@/utils/eventBus'

// 键盘按键码定义
const ctrlKey = 17
const commandKey = 91
const vKey = 86      // 粘贴
const cKey = 67      // 复制
const xKey = 88      // 剪切
const yKey = 89      // 重做
const zKey = 90      // 撤销
const gKey = 71      // 组合
const bKey = 66      // 拆分
const lKey = 76      // 锁定
const uKey = 85      // 解锁
const sKey = 83      // 保存
const pKey = 80      // 预览
const dKey = 68      // 删除
const deleteKey = 46 // 删除键
const eKey = 69      // 清空画布

// 支持的快捷键码列表
export const keycodes = [66, 67, 68, 69, 71, 76, 80, 83, 85, 86, 88, 89, 90]

// 基础快捷键映射（解锁状态下可用）
const basemap = {
    [vKey]: paste,
    [yKey]: redo,
    [zKey]: undo,
    [sKey]: save,
    [pKey]: preview,
    [eKey]: clearCanvas,
}

// 锁定状态下的快捷键映射
const lockMap = {
    ...basemap,
    [uKey]: unlock,
}

// 解锁状态下的完整快捷键映射
const unlockMap = {
    ...basemap,
    [cKey]: copy,
    [xKey]: cut,
    [gKey]: compose,
    [bKey]: decompose,
    [dKey]: deleteComponent,
    [deleteKey]: deleteComponent,
    [lKey]: lock,
}

let isCtrlOrCommandDown = false  // Ctrl 或 Command 键是否按下

/**
 * 监听全局键盘事件 - 实现编辑器快捷键功能
 */
export function listenGlobalKeyDown() {
    const store = useMainStore()

    window.onkeydown = (e) => {
        if (!store.isInEditor) return

        const { curComponent } = store
        const { keyCode } = e

        // 记录 Ctrl/Command 键按下状态
        if (keyCode === ctrlKey || keyCode === commandKey) {
            isCtrlOrCommandDown = true
        } else if (keyCode == deleteKey && curComponent) {
            // 删除组件
            store.deleteComponent()
        } else if (isCtrlOrCommandDown) {
            // 根据组件锁定状态执行对应快捷键
            if (unlockMap[keyCode] && (!curComponent || !curComponent.isLock)) {
                e.preventDefault()
                unlockMap[keyCode]()
            } else if (lockMap[keyCode] && curComponent && curComponent.isLock) {
                e.preventDefault()
                lockMap[keyCode]()
            }
        }
    }

    window.onkeyup = (e) => {
        if (e.keyCode === ctrlKey || e.keyCode === commandKey) {
            isCtrlOrCommandDown = false
        }
    }

    // 点击鼠标时重置编辑器状态
    window.onmousedown = () => {
        store.setInEditorStatus(false)
    }
}

/**
 * 复制选中的组件
 */
function copy() {
    const store = useMainStore()
    store.copy()
}

/**
 * 粘贴剪贴板中的组件
 */
function paste() {
    const store = useMainStore()
    store.paste(false)
}

/**
 * 剪切选中的组件
 */
function cut() {
    const store = useMainStore()
    store.cut()
}

/**
 * 重做操作
 */
async function redo() {
    const store = await useMainStore()
    await store.redo()
}

/**
 * 撤销操作
 */
async function undo() {
    const store = await useMainStore()
    await store.undo()
}

/**
 * 组合选中的组件为分组
 */
async function compose() {
    const store = await useMainStore()
    if (store.areaData.components.length) {
        store.compose()
        store.recordSnapshot()
    }
}

/**
 * 拆分选中的分组
 */
async function decompose() {
    const store = await useMainStore()
    const curComponent = store.curComponent
    if (curComponent && !curComponent.isLock && curComponent.component == 'Group') {
        store.decompose()
        store.recordSnapshot()
    }
}

/**
 * 保存编辑器数据
 */
function save() {
    eventBus.emit('save')
}

/**
 * 进入预览模式
 */
function preview() {
    eventBus.emit('preview')
}

/**
 * 删除选中的组件
 */
function deleteComponent() {
    const store = useMainStore()
    store.deleteComponent()
}

/**
 * 清空画布
 */
function clearCanvas() {
    eventBus.emit('clearCanvas')
}

/**
 * 锁定选中的组件
 */
async function lock() {
    const store = await useMainStore()
    await store.lock()
}

/**
 * 解锁选中的组件
 */
async function unlock() {
    const store = await useMainStore()
    await store.unlock()
}