<template>
    <div class="v-map-attr">
        <el-collapse v-model="activeCollapse">
            <el-collapse-item title="地图设置" name="map">
                <el-form label-width="80px" size="small">
                    <el-form-item label="标题">
                        <el-input v-model="config.title" />
                    </el-form-item>

                    <el-form-item label="地图类型">
                        <el-select v-model="config.mapName">
                            <el-option label="中国地图" value="china" />
                        </el-select>
                    </el-form-item>

                    <el-form-item label="允许交互">
                        <el-switch v-model="config.roam" />
                        <span class="tip">开启后可缩放/平移</span>
                    </el-form-item>

                    <el-form-item label="缩放级别">
                        <el-slider
                            v-model="config.zoom"
                            :min="0.5"
                            :max="5"
                            :step="0.1"
                        />
                    </el-form-item>

                    <el-form-item label="中心点经度">
                        <el-input-number
                            v-model="config.center[0]"
                            :precision="4"
                            :step="1"
                            size="small"
                            style="width: 100%"
                        />
                    </el-form-item>

                    <el-form-item label="中心点纬度">
                        <el-input-number
                            v-model="config.center[1]"
                            :precision="4"
                            :step="1"
                            size="small"
                            style="width: 100%"
                        />
                    </el-form-item>
                </el-form>
            </el-collapse-item>

            <el-collapse-item title="样式设置" name="style">
                <el-form label-width="80px" size="small">
                    <el-form-item label="区域颜色">
                        <el-color-picker v-model="config.areaColor" />
                    </el-form-item>

                    <el-form-item label="边框颜色">
                        <el-color-picker v-model="config.borderColor" />
                    </el-form-item>

                    <el-form-item label="边框宽度">
                        <el-input-number v-model="config.borderWidth" :min="0" :max="5" />
                    </el-form-item>

                    <el-form-item label="显示标签">
                        <el-switch v-model="config.showLabel" />
                    </el-form-item>

                    <el-form-item label="标签颜色">
                        <el-color-picker v-model="config.labelColor" />
                    </el-form-item>
                </el-form>
            </el-collapse-item>

            <el-collapse-item title="视觉映射" name="visualMap">
                <el-form label-width="80px" size="small">
                    <el-form-item label="启用">
                        <el-switch v-model="config.showVisualMap" />
                    </el-form-item>

                    <template v-if="config.showVisualMap">
                        <el-form-item label="最小值">
                            <el-input-number v-model="config.visualMin" />
                        </el-form-item>

                        <el-form-item label="最大值">
                            <el-input-number v-model="config.visualMax" />
                        </el-form-item>

                        <el-form-item label="色带">
                            <div class="color-range">
                                <el-color-picker
                                    v-for="(color, i) in config.colorRange"
                                    :key="i"
                                    v-model="config.colorRange[i]"
                                    size="small"
                                />
                            </div>
                        </el-form-item>
                    </template>
                </el-form>
            </el-collapse-item>

            <el-collapse-item title="数据配置" name="data">
                <el-button type="primary" size="small" @click="showDataEditor = true">
                    配置区域数据
                </el-button>

                <div v-if="config.data?.length" class="data-preview">
                    <p>已配置 {{ config.data.length }} 个区域</p>
                </div>
            </el-collapse-item>
        </el-collapse>

        <el-dialog v-model="showDataEditor" title="配置区域数据" width="600px">
            <el-table
                :data="config.data"
                border
                size="small"
                max-height="400"
            >
                <el-table-column prop="name" label="区域名称" width="150">
                    <template #default="{ row }">
                        <el-input v-model="row.name" size="small" />
                    </template>
                </el-table-column>
                <el-table-column prop="value" label="数值">
                    <template #default="{ row }">
                        <el-input-number v-model="row.value" size="small" style="width: 100%" />
                    </template>
                </el-table-column>
                <el-table-column label="操作" width="80">
                    <template #default="{ $index }">
                        <el-button
                            type="danger"
                            size="small"
                            link
                            @click="removeDataRow($index)"
                        >
                            删除
                        </el-button>
                    </template>
                </el-table-column>
            </el-table>
            <template #footer>
                <el-button size="small" @click="addDataRow">添加行</el-button>
                <el-button type="primary" size="small" @click="showDataEditor = false">确定</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useMainStore } from '@/store'

const store = useMainStore()
const activeCollapse = ref(['map', 'style'])
const showDataEditor = ref(false)

const config = computed(() => {
    return store.curComponent?.propValue || {
        title: '',
        mapName: 'china',
        roam: true,
        zoom: 1.2,
        center: [104.195397, 35.86166],
        areaColor: '#194a77',
        borderColor: '#4eaef7',
        borderWidth: 1,
        showLabel: true,
        labelColor: '#fff',
        showVisualMap: false,
        visualMin: 0,
        visualMax: 100,
        colorRange: ['#50a3ba', '#eac736', '#d94e5d'],
        data: [],
        regions: [],
    }
})

const addDataRow = () => {
    if (!config.value.data) {
        config.value.data = []
    }
    config.value.data.push({ name: '', value: 0 })
}

const removeDataRow = (index) => {
    config.value.data.splice(index, 1)
}
</script>

<style scoped lang="scss">
.v-map-attr {
  .tip {
    margin-left: 8px;
    font-size: 12px;
    color: #999;
  }

  .color-range {
    display: flex;
    gap: 4px;
  }

  .data-preview {
    margin-top: 8px;
    padding: 8px;
    background: #f5f7fa;
    border-radius: 4px;

    p {
      margin: 0;
      font-size: 12px;
      color: #666;
    }
  }
}
</style>
