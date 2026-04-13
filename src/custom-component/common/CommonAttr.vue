<template>
    <div class="v-common-attr" @mousedown="setInitial(curComponent.style)" @mouseup="handleStyleChange">
        <el-collapse v-model="activeName" accordion @change="onChange">
            <el-collapse-item title="通用样式" name="style">
                <el-form>
                    <el-form-item v-for="({ key, label }, index) in styleKeys" :key="index" :label="label">
                        <el-color-picker v-if="isIncludesColor(key)" v-model="curComponent.style[key]" show-alpha></el-color-picker>
                        <el-select v-else-if="selectKey.includes(key)" v-model="curComponent.style[key]">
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
import { useMainStore } from '@/store'
import { styleData, textAlignOptions, borderStyleOptions, verticalAlignOptions, selectKey, optionMap } from '@/utils/attr'
import Request from './Request.vue'
import Linkage from './Linkage.vue'
import { StyleCommand } from '@/utils/history'

const store = useMainStore()
const curComponent = computed(() => store.curComponent)

const activeName = ref('')
let initialStyle = null

const styleKeys = computed(() => {
    if (curComponent.value) {
        const curComponentStyleKeys = Object.keys(curComponent.value.style)
        return styleData.filter(item => curComponentStyleKeys.includes(item.key))
    }

    return []
})

watch(curComponent, () => {
    activeName.value = curComponent.value?.collapseName
})

// 初始化 activeName
activeName.value = curComponent.value?.collapseName

const setInitial = (style) => {
    initialStyle = JSON.parse(JSON.stringify(style))
}

const handleStyleChange = () => {
    if (!curComponent.value || !initialStyle) return
    
    const currentStyle = curComponent.value.style
    const changedKeys = []
    const prevStyle = {}
    const newStyle = {}
    
    Object.keys(currentStyle).forEach(key => {
        if (initialStyle[key] !== currentStyle[key]) {
            changedKeys.push(key)
            prevStyle[key] = initialStyle[key]
            newStyle[key] = currentStyle[key]
        }
    })
    
    if (changedKeys.length > 0) {
        const command = new StyleCommand({
            componentId: curComponent.value.id,
            prevStyle,
            newStyle,
        })
        store.recordSnapshot(command)
    }
    
    initialStyle = JSON.parse(JSON.stringify(currentStyle))
}

const setFontSize = () => {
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
