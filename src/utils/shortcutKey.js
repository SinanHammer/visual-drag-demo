import { useMainStore } from '@/store'
import eventBus from '@/utils/eventBus'

const ctrlKey = 17,
    commandKey = 91,
    vKey = 86,
    cKey = 67,
    xKey = 88,
    yKey = 89,
    zKey = 90,
    gKey = 71,
    bKey = 66,
    lKey = 76,
    uKey = 85,
    sKey = 83,
    pKey = 80,
    dKey = 68,
    deleteKey = 46,
    eKey = 69

export const keycodes = [66, 67, 68, 69, 71, 76, 80, 83, 85, 86, 88, 89, 90]

const basemap = {
    [vKey]: paste,
    [yKey]: redo,
    [zKey]: undo,
    [sKey]: save,
    [pKey]: preview,
    [eKey]: clearCanvas,
}

const lockMap = {
    ...basemap,
    [uKey]: unlock,
}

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

let isCtrlOrCommandDown = false

export function listenGlobalKeyDown() {
    const store = useMainStore()

    window.onkeydown = (e) => {
        if (!store.isInEdiotr) return

        const { curComponent } = store
        const { keyCode } = e
        if (keyCode === ctrlKey || keyCode === commandKey) {
            isCtrlOrCommandDown = true
        } else if (keyCode == deleteKey && curComponent) {
            store.deleteComponent()
            store.recordSnapshot()
        } else if (isCtrlOrCommandDown) {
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

    window.onmousedown = () => {
        store.setInEditorStatus(false)
    }
}

function copy() {
    const store = useMainStore()
    store.copy()
}

function paste() {
    const store = useMainStore()
    store.paste()
    store.recordSnapshot()
}

function cut() {
    const store = useMainStore()
    store.cut()
}

function redo() {
    const store = useMainStore()
    store.redo()
}

function undo() {
    const store = useMainStore()
    store.undo()
}

function compose() {
    const store = useMainStore()
    if (store.areaData.components.length) {
        store.compose()
        store.recordSnapshot()
    }
}

function decompose() {
    const store = useMainStore()
    const curComponent = store.curComponent
    if (curComponent && !curComponent.isLock && curComponent.component == 'Group') {
        store.decompose()
        store.recordSnapshot()
    }
}

function save() {
    eventBus.emit('save')
}

function preview() {
    eventBus.emit('preview')
}

function deleteComponent() {
    const store = useMainStore()
    if (store.curComponent) {
        store.deleteComponent()
        store.recordSnapshot()
    }
}

function clearCanvas() {
    eventBus.emit('clearCanvas')
}

function lock() {
    const store = useMainStore()
    store.lock()
}

function unlock() {
    const store = useMainStore()
    store.unlock()
}
