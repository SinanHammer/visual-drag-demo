import { ref } from 'vue'
import { $ } from '@/utils/utils'

// 编辑器/区域/右键菜单状态域（无跨域依赖）
export function useEditorArea() {
    const areaData = ref({
        style: { top: 0, left: 0, width: 0, height: 0 },
        components: [],
    })

    const editor = ref(null)

    const menuTop = ref(0)
    const menuLeft = ref(0)
    const menuShow = ref(false)

    const getEditor = () => {
        editor.value = $('#editor')
    }

    const setAreaData = (data) => {
        areaData.value = data
    }

    const showContextMenu = ({ top, left }) => {
        menuShow.value = true
        menuTop.value = top
        menuLeft.value = left
    }

    const hideContextMenu = () => {
        menuShow.value = false
    }

    return {
        areaData,
        editor,
        menuTop,
        menuLeft,
        menuShow,

        getEditor,
        setAreaData,
        showContextMenu,
        hideContextMenu,
    }
}
