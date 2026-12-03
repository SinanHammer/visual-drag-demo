<template>
    <div class="v-common-attr">
        <el-collapse v-model="activeName" accordion @change="onChange">
            <el-collapse-item title="通用样式" name="style">
                <el-form>
                    <el-form-item v-for="({ key, label }, index) in styleKeys" :key="index" :label="label">
                        <el-color-picker
                            v-if="isIncludesColor(key)"
                            v-model="curComponent.style[key]"
                            show-alpha
                            @change="handleColorChange(key)"
                        ></el-color-picker>
                        <el-select v-else-if="selectKey.includes(key)" v-model="curComponent.style[key]" @change="handleSelectChange(key)">
                            <el-option
                                v-for="item in optionMap[key]"
                                :key="item.value"
                                :label="item.label"
                                :value="item.value"
                            ></el-option>
                        </el-select>
                        <el-input
                            v-else-if="key=='fontSize' && curComponent.component=='VText'"
                            v-model.number="curComponent.style[key]"
                            type="number"
                            @input="async () => await setFontStyle(curComponent.value)"
                        />
                        <el-input
                            v-else
                            v-model.number="curComponent.style[key]"
                            type="number"
                            @change="() => debouncedStyleCommit(key)"
                        />
                    </el-form-item>
                </el-form>
            </el-collapse-item>
            <Request v-if="curComponent.request"></Request>
            <Linkage v-if="curComponent.linkage"></Linkage>
        </el-collapse>
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { debounce } from 'lodash-es'
import { useMainStore } from '@/store'
import { styleData, textAlignOptions, borderStyleOptions, verticalAlignOptions, selectKey, optionMap } from '@/utils/attr'
import Request from './Request.vue'
import Linkage from './Linkage.vue'
import { StyleCommand } from '@/utils/history'

const store = useMainStore()
const curComponent = computed(() => store.curComponent)

const activeName = ref('')
// 记录每个字段变更前的值，用于生成 StyleCommand
const prevStyleCache = ref({})

const styleKeys = computed(() => {
    if (curComponent.value) {
        const curComponentStyleKeys = Object.keys(curComponent.value.style)
        return styleData.filter(item => curComponentStyleKeys.includes(item.key))
    }

    return []
})

// 监听当前组件切换时，缓存初始样式
watch(curComponent, (newComp) => {
    activeName.value = newComp?.collapseName
    if (newComp) {
        prevStyleCache.value = JSON.parse(JSON.stringify(newComp.style))
    }
}, { immediate: true })

/**
 * 提交样式变更到历史记录（防抖 300ms）
 * 对比缓存的 prevStyleCache 与当前值，生成 StyleCommand
 */
const commitStyleChange = (changedKey) => {
    if (!curComponent.value) return

    const prevValue = prevStyleCache.value[changedKey]
    const newValue = curComponent.value.style[changedKey]

    if (prevValue === newValue) return

    const command = new StyleCommand({
        componentId: curComponent.value.id,
        prevStyle: { [changedKey]: prevValue },
        newStyle: { [changedKey]: newValue },
    })
    store.recordSnapshot(command)

    // 更新缓存
    prevStyleCache.value[changedKey] = newValue
}

// 防抖版本：数字输入框 onChange 时触发（300ms）
const debouncedStyleCommit = debounce((key) => {
    commitStyleChange(key)
}, 300)

// 颜色选择器和下拉框：立即提交（无需防抖）
const handleColorChange = (key) => {
    commitStyleChange(key)
}

const handleSelectChange = (key) => {
    commitStyleChange(key)
}

const setFontSize = () => {
    const initialStyle = prevStyleCache.value
    const proportion = curComponent.value.style.fontSize / initialStyle.fontSize
    const updatedStyle = {
        width: (proportion * initialStyle.width).toFixed(4),
        height: (proportion * initialStyle.height).toFixed(4),
        padding: (proportion * initialStyle.padding).toFixed(4),
    }

    const prevStyle = {
        width: curComponent.value.style.width,
        height: curComponent.value.style.height,
        padding: curComponent.value.style.padding,
    }

    curComponent.value.style = { ...curComponent.value.style, ...updatedStyle }
    store.setShapeStyle(curComponent.value.style)

    const command = new StyleCommand({
        componentId: curComponent.value.id,
        prevStyle,
        newStyle: updatedStyle,
    })
    store.recordSnapshot(command)

    // 更新缓存
    prevStyleCache.value = JSON.parse(JSON.stringify(curComponent.value.style))
}

const onChange = () => {
    curComponent.value.collapseName = activeName.value
}

const isIncludesColor = (str) => {
    return str.toLowerCase().includes('color')
}
</script>

<style lang="scss">
.v-common-attr {
    .el-input-group__prepend {
        padding: 0 10px;
    }
}
</style>
