<template>
    <div>
        <div :class="isDarkMode ? 'dark toolbar' : 'toolbar'">
            <AIGenerator />
            <el-button @click="onAceEditorChange">JSON</el-button>
            <el-button @click="onImportJSON">导入</el-button>
            <el-button @click="onExportJSON">导出</el-button>
            <el-button @click="undo">撤消</el-button>
            <el-button @click="redo">重做</el-button>
            <label for="input" class="insert">
                插入图片
                <input
                    id="input"
                    type="file"
                    hidden
                    @change="handleFileChange"
                />
            </label>

            <el-button style="margin-left: 10px;" @click="preview(false)">预览</el-button>
            <el-button @click="save">保存</el-button>
            <el-button @click="clearCanvas">清空画布</el-button>
            <el-button :disabled="!areaData.components.length" @click="compose">组合</el-button>
            <el-button
                :disabled="!curComponent || curComponent.isLock || curComponent.component != 'Group'"
                @click="decompose"
            >
                拆分
            </el-button>

            <el-button :disabled="!curComponent || curComponent.isLock" @click="lock">锁定</el-button>
            <el-button :disabled="!curComponent || !curComponent.isLock" @click="unlock">解锁</el-button>
            <el-button @click="preview(true)">截图</el-button>

            <!-- 等间距分布按钮（多选 ≥3 组件时可用） -->
            <el-button
                :disabled="areaData.components.length < 3"
                @click="handleDistributeH"
                title="水平等间距分布"
            >
                水平分布
            </el-button>
            <el-button
                :disabled="areaData.components.length < 3"
                @click="handleDistributeV"
                title="垂直等间距分布"
            >
                垂直分布
            </el-button>

            <div class="canvas-config">
                <span>画布大小</span>
                <input v-model="canvasStyleData.width" />
                <span>*</span>
                <input v-model="canvasStyleData.height" />
            </div>
            <div class="canvas-config">
                <span>画布比例</span>
                <input v-model="scale" @input="handleScaleChange" /> %
            </div>
            <el-switch
                v-model="switchValue"
                class="dark-mode-switch"
                active-color="#000"
                @change="handleToggleDarkMode"
            >
            </el-switch>
        </div>

        <!-- 预览 -->
        <Preview v-if="isShowPreview" :is-screenshot="isScreenshot" @close="handlePreviewChange" />
        <AceEditor v-if="isShowAceEditor" @closeEditor="closeEditor" />

        <el-dialog
            :title="isExport ? '导出数据' : '导入数据'"
            v-model="isShowDialog"
            :close-on-press-escape="false"
            :close-on-click-modal="false"
            width="600"
        >
            <el-input
                v-model="jsonData"
                type="textarea"
                :rows="20"
                placeholder="请输入 JSON 数据"
            >
            </el-input>
            <template #footer>
                <div class="dialog-footer">
                    <el-button @click="isShowDialog = false">取 消</el-button>
                    <el-upload
                        v-show="!isExport"
                        action="/"
                        :before-upload="beforeUpload"
                        :show-file-list="false"
                        accept="application/json"
                    >
                        <el-button type="primary">选择 JSON 文件</el-button>
                    </el-upload>
                    <el-button type="primary" @click="processJSON">确 定</el-button>
                </div>
            </template>
        </el-dialog>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import generateID from '@/utils/generateID'
import toast from '@/utils/toast'
import { useMainStore } from '@/store'
import { storeToRefs } from 'pinia'
import Preview from '@/components/Editor/Preview.vue'
import AceEditor from '@/components/Editor/AceEditor.vue'
import AIGenerator from '@/components/AIGenerator.vue'
import { commonStyle, commonAttr } from '@/custom-component/component-list'
import eventBus from '@/utils/eventBus'
import { $ } from '@/utils/utils'
import changeComponentsSizeWithScale, { changeComponentSizeWithScale } from '@/utils/changeComponentsSizeWithScale'
import { validateCanvas, validateComponentData } from '@/schemas/component.schema'
import { distributeHorizontal, distributeVertical } from '@/utils/distribute'

const store = useMainStore()
const { componentData, canvasStyleData, areaData, curComponent, curComponentIndex, isDarkMode } = storeToRefs(store)

const isShowPreview = ref(false)
const isShowAceEditor = ref(false)
const timer = ref(null)
const isScreenshot = ref(false)
const scale = ref(100)
const switchValue = ref(false)
const isShowDialog = ref(false)
const jsonData = ref('')
const isExport = ref(false)

onMounted(() => {
    eventBus.on('preview', preview)
    eventBus.on('save', save)
    eventBus.on('clearCanvas', clearCanvas)

    scale.value = canvasStyleData.value.scale
    const savedMode = JSON.parse(localStorage.getItem('isDarkMode'))
    if (savedMode) {
        handleToggleDarkMode(savedMode)
    }
})

const handleToggleDarkMode = (value) => {
    if (value !== null) {
        store.toggleDarkMode(value)
        switchValue.value = value
    }
}

const handleScaleChange = () => {
    clearTimeout(timer.value)
    store.setLastScale(scale.value)
    timer.value = setTimeout(() => {
        // 画布比例设一个最小值，不能为 0
        // eslint-disable-next-line no-bitwise
        scale.value = ~~scale.value || 1
        changeComponentsSizeWithScale(scale.value)
    }, 1000)
}

const onAceEditorChange = () => {
    isShowAceEditor.value = !isShowAceEditor.value
}

const closeEditor = () => {
    onAceEditorChange()
}

const lock = () => {
    store.lock()
}

const unlock = () => {
    store.unlock()
}

const compose = () => {
    store.compose()
    store.recordSnapshot()
}

const decompose = () => {
    store.decompose()
    store.recordSnapshot()
}

const undo = () => {
    store.undo()
}

const redo = () => {
    store.redo()
}

const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file.type.includes('image')) {
        toast('只能插入图片')
        return
    }

    const reader = new FileReader()
    reader.onload = (res) => {
        const fileResult = res.target.result
        const img = new Image()
        img.onload = () => {
            const component = {
                ...commonAttr,
                id: generateID(),
                component: 'Picture',
                label: '图片',
                icon: '',
                propValue: {
                    url: fileResult,
                    flip: {
                        horizontal: false,
                        vertical: false,
                    },
                },
                style: {
                    ...commonStyle,
                    top: 0,
                    left: 0,
                    width: img.width,
                    height: img.height,
                },
            }

            // 根据画面比例修改组件样式比例 https://github.com/woai3c/visual-drag-demo/issues/91
            changeComponentSizeWithScale(component)

            store.addComponent({ component })
            store.recordSnapshot()

            // 修复重复上传同一文件，@change 不触发的问题
            $('#input').setAttribute('type', 'text')
            $('#input').setAttribute('type', 'file')
        }

        img.src = fileResult
    }

    reader.readAsDataURL(file)
}

const preview = (isScreenshotParam) => {
    isScreenshot.value = isScreenshotParam
    isShowPreview.value = true
    store.setEditMode('preview')
}

const save = () => {
    // 保存前进行数据校验
    const canvasResult = validateCanvas(canvasStyleData.value)
    if (!canvasResult.valid) {
        ElMessage.error('画布数据异常: ' + canvasResult.errors[0])
        return
    }

    const compResult = validateComponentData(componentData.value, canvasStyleData.value)
    if (!compResult.valid) {
        ElMessage.warning('部分组件数据异常: ' + compResult.errors[0])
        // 仍然允许保存，但给出警告
    }

    localStorage.setItem('canvasData', JSON.stringify(componentData.value))
    localStorage.setItem('canvasStyle', JSON.stringify(canvasStyleData.value))
    ElMessage.success('保存成功')
}

const clearCanvas = () => {
    store.setCurComponent({ component: null, index: null })
    store.setComponentData([])
    store.recordSnapshot()
}

const handlePreviewChange = () => {
    isShowPreview.value = false
    store.setEditMode('edit')
}

const onImportJSON = () => {
    jsonData.value = ''
    isExport.value = false
    isShowDialog.value = true
}

const processJSON = () => {
    try {
        const data = JSON.parse(jsonData.value)
        if (!Array.isArray(data)) {
            ElMessage.error('数据格式错误，组件数据必须是一个数组')
            return
        }

        if (isExport.value) {
            downloadFileUtil(jsonData.value, 'application/json', 'data.json')
        } else {
            // 导入前校验
            const result = validateComponentData(data, canvasStyleData.value)
            if (!result.valid) {
                ElMessage.warning('导入数据存在问题: ' + result.errors[0] + '（已跳过无效组件）')
                // 过滤掉无效组件
                const validData = data.filter((_, i) => !result.invalidIndices.includes(i))
                store.setComponentData(validData)
            } else {
                store.setComponentData(data)
            }
        }

        isShowDialog.value = false
    } catch (error) {
        ElMessage.error('数据格式错误，请传入合法的 JSON 格式数据')
    }
}

const onExportJSON = () => {
    isShowDialog.value = true
    isExport.value = true
    jsonData.value = JSON.stringify(componentData.value, null, 4)
}

const downloadFileUtil = (data, type, fileName = '') => {
    const url = window.URL.createObjectURL(new Blob([data], { type }))
    const link = document.createElement('a')

    link.style.display = 'none'
    link.href = url
    link.setAttribute('download', fileName)
    document.body.appendChild(link)
    link.click()

    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
}

const beforeUpload = (e) => {
    // 通过json文件导入
    const reader = new FileReader()
    reader.readAsText(e)
    reader.onload = function () {
        jsonData.value = this.result
        console.log(this.result)
    }

    return false
}

// ==================== 等间距分布 ====================

const handleDistributeH = () => {
    const components = areaData.value.components
    if (components.length < 3) return

    const updates = distributeHorizontal(components)
    if (updates.length === 0) return

    store.recordSnapshot(draft => {
        updates.forEach(({ id, left }) => {
            const comp = draft.find(c => c.id === id)
            if (comp) {
                comp.style.left = left
            }
        })
    }, '水平等间距分布')
}

const handleDistributeV = () => {
    const components = areaData.value.components
    if (components.length < 3) return

    const updates = distributeVertical(components)
    if (updates.length === 0) return

    store.recordSnapshot(draft => {
        updates.forEach(({ id, top }) => {
            const comp = draft.find(c => c.id === id)
            if (comp) {
                comp.style.top = top
            }
        })
    }, '垂直等间距分布')
}
</script>

<style lang="scss" scoped>
.toolbar {
    padding: 15px 10px;
    white-space: nowrap;
    overflow-x: auto;
    background: var(--main-bg-color);
    border-color: var(--ace-bg-color);
    border-bottom: 1px solid var(--border-color);

    .canvas-config {
        display: inline-block;
        margin-left: 10px;
        font-size: 14px;
        color: var(--text-color);

        input {
            width: 50px;
            margin-left: 4px;
            outline: none;
            padding: 0 5px;
            border: 1px solid var(--border-color);
            color: #606266;
        }

        span {
            margin-left: 10px;
        }
    }

    .el-button--small {
        background: var(--main-bg-color);
        border: 1px solid var(--toolbar-border-color);
        color: var(--button-text-color);
    }

    .el-button--small:hover {
        background: var(--button-active-text-color);
        border-color: var(--actived-bg-color);
        color: var(--main-bg-color);
    }

    .insert {
        display: inline-block;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        border: 1px solid var(--toolbar-border-color);
        color: var(--text-color);
        appearance: none;
        text-align: center;
        box-sizing: border-box;
        outline: 0;
        margin: 0;
        transition: .1s;
        font-weight: 500;
        padding: 9px 15px;
        font-size: 12px;
        border-radius: 3px;
        margin-left: 10px;
    }

    .insert {
        background: var(--main-bg-color);
        border: 1px solid var(--toolbar-border-color);
        color: var(--button-text-color);

        &:active {
            background: var(--button-active-text-color);
            border-color: var(--actived-bg-color);
            color: var(--main-bg-color);
        }

        &:hover {
            background: var(--button-active-text-color);
            border-color: var(--actived-bg-color);
            color: var(--main-bg-color);
        }
    }

    .el-button.is-disabled {
        color: var(--disable-text-color);
        border-color: var(--disable-border-color);
        background: var(--main-bg-color);

        &:hover {
            background: var(--main-bg-color);
        }
    }
}

.dialog-footer {
    display: flex;
    justify-content: flex-end;

    & > * {
        margin-left: 10px;
    }
}
</style>
