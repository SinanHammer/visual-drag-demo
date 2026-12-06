<template>
    <div class="home">
        <Toolbar />

        <main>
            <section :class="leftList ? 'left active' : 'left inactive'">
                <ComponentList />
                <RealTimeComponentList />
            </section>
            <el-button
                title="show-list-btn"
                class="btn show-list left-btn"
                :icon="leftList ? 'ArrowLeft' : 'ArrowRight'"
                @click="isShowLeft"
            >
            </el-button>
            <section class="center" :style="rightList ? 'margin-right:288px' : 'margin-right:10px'">
                <div
                    class="content"
                    @drop="handleDrop"
                    @dragover="handleDragOver"
                    @mousedown="handleMouseDown"
                    @mouseup="deselectCurComponent"
                >
                    <Editor />
                </div>
            </section>
            <section :class="rightList ? 'right active' : 'right inactive'">
                <el-tabs v-if="curComponent" v-model="activeName">
                    <el-tab-pane label="属性" name="attr">
                        <component :is="curComponent.component + 'Attr'" />
                    </el-tab-pane>
                    <el-tab-pane label="动画" name="animation" style="padding-top: 20px;">
                        <AnimationList />
                    </el-tab-pane>
                    <el-tab-pane label="事件" name="events" style="padding-top: 20px;">
                        <EventList />
                    </el-tab-pane>
                </el-tabs>
                <CanvasAttr v-else></CanvasAttr>
            </section>
            <el-button
                title="show-list-btn"
                class="btn show-list right-btn"
                :icon="rightList ? 'ArrowRight' : 'ArrowLeft'"
                @click="isShowRight"
            >
            </el-button>
        </main>
    </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import Editor from '@/components/Editor/index.vue'
import ComponentList from '@/components/ComponentList.vue'
import AnimationList from '@/components/AnimationList.vue'
import EventList from '@/components/EventList.vue'
import componentList from '@/custom-component/component-list'
import Toolbar from '@/components/Toolbar.vue'
import RealTimeComponentList from '@/components/RealTimeComponentList.vue'
import CanvasAttr from '@/components/CanvasAttr.vue'
import { useMainStore } from '@/store'
import { setDefaultcomponentData } from '@/store'
import { deepCopy } from '@/utils/utils'
import generateID from '@/utils/generateID'
import { listenGlobalKeyDown } from '@/utils/shortcutKey'
import { changeComponentSizeWithScale } from '@/utils/changeComponentsSizeWithScale'
import { parseCanvasDocument } from '@/utils/canvasPersistence'
import { validateCanvasDocument } from '@/schemas/component.schema'

const store = useMainStore()
const { componentData, curComponent, isClickComponent, canvasStyleData, editor, rightList, isDarkMode } = storeToRefs(store)

const activeName = ref('attr')
const leftList = ref(true)

// 主题类挂载在 html 上：驱动 element-plus 官方暗色变量与亮色覆盖
watch(isDarkMode, (val) => {
    document.documentElement.classList.toggle('dark', val)
    document.documentElement.classList.toggle('theme-light', !val)
}, { immediate: true })

const restore = () => {
    const savedDocument = localStorage.getItem('canvasDocument')
    if (savedDocument) {
        try {
            const document = parseCanvasDocument(savedDocument)
            const documentResult = validateCanvasDocument(document)
            if (documentResult.valid) {
                setDefaultcomponentData(document.components)
                store.setComponentData(document.components)
            } else {
                console.warn('保存的画布文档存在问题，已跳过恢复:', documentResult.errors)
            }

            if (document.canvasStyle && Object.keys(document.canvasStyle).length > 0) {
                store.setCanvasStyle(document.canvasStyle)
            }
            return
        } catch (error) {
            console.warn('版本化画布文档恢复失败，尝试旧版存储:', error.message)
        }
    }

    if (localStorage.getItem('canvasData')) {
        const legacyData = JSON.parse(localStorage.getItem('canvasData'))
        setDefaultcomponentData(legacyData)
        store.setComponentData(legacyData)
    }

    if (localStorage.getItem('canvasStyle')) {
        store.setCanvasStyle(JSON.parse(localStorage.getItem('canvasStyle')))
    }
}

onMounted(() => {
    restore()
    listenGlobalKeyDown()
    const savedMode = localStorage.getItem('isDarkMode')
    if (savedMode !== null) {
        store.toggleDarkMode(JSON.parse(savedMode))
    }
})

const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()

    const index = e.dataTransfer.getData('index')
    const rectInfo = editor.value.getBoundingClientRect()
    if (index && index !== 'undefined') {
        const component = deepCopy(componentList[index])
        if (!component) return
        component.style.top = e.clientY - rectInfo.y
        component.style.left = e.clientX - rectInfo.x
        component.id = generateID()

        changeComponentSizeWithScale(component)

        store.addComponent({ component })
        store.recordSnapshot()
    }
}

const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
}

const handleMouseDown = (e) => {
    e.stopPropagation()
    store.setClickComponentStatus(false)
    store.setInEditorStatus(true)
}

const deselectCurComponent = (e) => {
    if (!isClickComponent.value) {
        store.setCurComponent({ component: null, index: null })
    }

    if (e.button != 2) {
        store.hideContextMenu()
    }
}

const isShowLeft = () => {
    leftList.value = !leftList.value
}

const isShowRight = () => {
    store.isShowRightList()
}
</script>

<style lang="scss">
.home {
    height: 100vh;
    background: var(--main-bg-color);

    main {
        height: calc(100% - 42px);
        position: relative;
        background: var(--secondary-bg-color);

        .show-list {
            position: absolute;
            z-index: 9;
            top: 40%;
            transition: all .3s;
        }

        .left-btn,
        .right-btn {
            background: var(--main-bg-color);
            color: var(--button-text-color);
            border: 1px;
        }

        .left-btn {
            margin-left: 220px;
            border-radius: 0 50% 50% 0;
            padding: 9px 4px 9px 2px;
        }

        .right-btn {
            right: 0;
            margin-right: 288px;
            border-radius: 50% 0 0 50%;
            padding: 9px 2px 9px 4px;
        }

        .left,
        .right {
            position: absolute;
            height: 100%;
            top: 0;
            transition: all .3s;
            background: var(--main-bg-color);
            color: var(--text-color);
        }

        .left {
            width: 220px;
            left: 0;
            box-shadow: var(--panel-shadow, 0 2px 12px rgb(0, 0, 0, 0.06));

            .real-time-component-list .list:hover {
                color: var(--text-color);
            }

            .real-time-component-list .actived.list {
                color: var(--actived-text-color);
                background-color: var(--actived-bg-color);
            }

            .real-time-component-list .list {
                color: var(--text-color);
            }

            & > div {
                overflow: auto;

                &:first-child {
                    border-bottom: 1px solid var(--border-color);
                }
            }
        }

        .center {
            margin: 0 288px 0 220px;
            background: var(--secondary-bg-color);
            height: 100%;
            overflow: auto;
            padding: 20px;
            transition: all .3s;
        }

        .placeholder {
            text-align: center;
            color: var(--placeholder-text-color);
        }

        .left.inactive {
            width: 10px;
            overflow: hidden;

            div {
                opacity: 0;
            }
        }

        .left.inactive ~ .center,
        .left.inactive ~ .btn.left-btn {
            margin-left: 10px;
        }

        .right {
            position: absolute;
            height: 100%;
            width: 288px;
            right: 0;
            top: 0;
            transition: all .3s;
            background-color: var(--main-bg-color);

            .el-select {
                width: 100%;
            }

            .el-form-item__label {
                color: var(--text-color);
            }

            .el-tabs__item.is-top {
                color: var(--text-color);

                &.is-active {
                    color: var(--actived-text-color);
                }
            }

            .el-input__inner {
                background-color: var(--placeholder-bg-color);
                color: var(--text-color);
                border-color: var(--border-color);
            }

            textarea.el-textarea__inner {
                background-color: var(--placeholder-bg-color);
                color: var(--text-color);
            }

            .el-select-dropdown__item {
                color: var(--text-color);
            }

            .linkage-container .linkage-component {
                border-color: var(--border-color);

                .div-guanbi {
                    color: var(--border-color);
                    border-color: var(--border-color);
                }
            }
        }

        .right.inactive {
            width: 10px;
            overflow: hidden;

            div {
                opacity: 0;
            }
        }

        .right.inactive ~ .btn.right-btn {
            margin-right: 10px;
        }

        .center {
            margin-left: 200px;
            margin-right: 288px;
            background: var(--secondary-bg-color);
            height: 100%;
            overflow: auto;
            padding: 20px;
            transition: all .3s;

            .content {
                width: 100%;
                height: 100%;
                overflow: auto;
            }
        }
    }

    .placeholder {
        text-align: center;
        color: var(--placeholder-text-color);
    }

    .global-attr {
        padding: 10px;
    }

    .el-collapse {
        border-color: var(--border-color);
    }

    .el-collapse-item__header,
    .el-collapse-item__wrap {
        border-color: var(--border-color);
        background-color: var(--main-bg-color);
        color: var(--text-color);
    }

    .el-collapse-item__header.is-active {
        border-bottom-color: transparent !important;
    }

    .el-tabs__item {
        color: var(--text-color);
    }

    .animation-list {
        .el-tabs.el-tabs--top {
            background-color: var(--main-bg-color);
        }

        .el-scrollbar__view {
            margin-top: 30px;
        }
    }

    .ace {
        background: var(--ace-bg-color);
        border-color: var(--main-bg-color);

        .ace_editor,
        .ace_gutter {
            background-color: var(--main-bg-color);
            color: var(--text-color);
        }
    }
}

</style>
