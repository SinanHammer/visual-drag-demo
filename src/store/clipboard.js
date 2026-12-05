import { ref } from 'vue'
import { deepCopy } from '@/utils/utils'
import toast from '@/utils/toast'
import generateID from '@/utils/generateID'

// 剪贴板域：复制/粘贴/剪切（依赖 componentState、componentActions 与 editorArea 的菜单位置）
export function useClipboard({ curComponent, curComponentIndex, recordSnapshot, addComponent, deleteComponent, menuTop, menuLeft }) {
    const copyData = ref(null)
    const isCut = ref(false)

    const copy = () => {
        if (!curComponent.value) {
            toast('请选择组件')
            return
        }
        restorePreCutData()
        copyData.value = {
            data: deepCopy(curComponent.value),
            index: curComponentIndex.value,
        }
        isCut.value = false
    }

    const paste = (isMouse) => {
        if (!copyData.value) {
            toast('请选择组件')
            return
        }

        const data = deepCopy(copyData.value.data)
        data.id = generateID()

        if (isMouse) {
            data.style.top = menuTop.value
            data.style.left = menuLeft.value
        } else {
            data.style.top += 10
            data.style.left += 10
        }

        if (data.component === 'Group') {
            data.propValue.forEach((component, i) => {
                data.propValue[i] = deepCopyHelper(component)
            })
        }

        recordSnapshot(draft => {
            draft.push(data)
        }, '粘贴组件')

        if (isCut.value) {
            copyData.value = null
        }
    }

    const cut = () => {
        if (!curComponent.value) {
            toast('请选择组件')
            return
        }
        restorePreCutData()
        copyData.value = {
            data: deepCopy(curComponent.value),
            index: curComponentIndex.value,
        }
        deleteComponent()
        isCut.value = true
    }

    const restorePreCutData = () => {
        if (isCut.value && copyData.value) {
            const data = deepCopy(copyData.value.data)
            const index = copyData.value.index
            addComponent({ component: data, index })
            if (curComponentIndex.value >= index) {
                curComponentIndex.value++
            }
        }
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

    return {
        copyData,
        isCut,
        copy,
        paste,
        cut,
    }
}
