<template>
    <div class="v-heatmap-attr">
        <el-collapse v-model="activeCollapse">
            <el-collapse-item title="基础设置" name="basic">
                <el-form label-width="80px" size="small">
                    <el-form-item label="标题">
                        <el-input v-model="config.title" />
                    </el-form-item>

                    <el-form-item label="允许交互">
                        <el-switch v-model="config.roam" />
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
                            size="small"
                            style="width: 100%"
                        />
                    </el-form-item>

                    <el-form-item label="中心点纬度">
                        <el-input-number
                            v-model="config.center[1]"
                            :precision="4"
                            size="small"
                            style="width: 100%"
                        />
                    </el-form-item>
                </el-form>
            </el-collapse-item>

            <el-collapse-item title="热力图设置" name="heatmap">
                <el-form label-width="80px" size="small">
                    <el-form-item label="点半径">
                        <el-slider v-model="config.pointSize" :min="5" :max="50" />
                    </el-form-item>

                    <el-form-item label="模糊大小">
                        <el-slider v-model="config.blurSize" :min="5" :max="50" />
                    </el-form-item>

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
                </el-form>
            </el-collapse-item>

            <el-collapse-item title="数据配置" name="data">
                <el-button type="primary" size="small" @click="showDataEditor = true">
                    配置热力数据
                </el-button>

                <div v-if="config.data?.length" class="data-preview">
                    <p>已配置 {{ config.data.length }} 个数据点</p>
                </div>
            </el-collapse-item>
        </el-collapse>

        <el-dialog v-model="showDataEditor" title="配置热力数据" width="700px">
            <el-table
                :data="config.data"
                border
                size="small"
                max-height="400"
            >
                <el-table-column prop="0" label="经度" width="120">
                    <template #default="{ row }">
                        <el-input-number
                            v-model="row[0]"
                            :precision="4"
                            size="small"
                            style="width: 100%"
                        />
                    </template>
                </el-table-column>
                <el-table-column prop="1" label="纬度" width="120">
                    <template #default="{ row }">
                        <el-input-number
                            v-model="row[1]"
                            :precision="4"
                            size="small"
                            style="width: 100%"
                        />
                    </template>
                </el-table-column>
                <el-table-column prop="2" label="权重值" width="100">
                    <template #default="{ row }">
                        <el-input-number v-model="row[2]" size="small" style="width: 100%" />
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
const activeCollapse = ref(['basic', 'heatmap'])
const showDataEditor = ref(false)

const config = computed(() => {
    return store.curComponent?.propValue || {
        title: '热力分布',
        mapName: 'china',
        roam: true,
        zoom: 1.2,
        center: [104.195397, 35.86166],
        pointSize: 12,
        blurSize: 18,
        visualMin: 0,
        visualMax: 100,
        colorRange: ['#313695', '#4575b4', '#74add1', '#abd9e9', '#e0f3f8', '#ffffbf', '#fee090', '#fdae61', '#f46d43', '#d73027', '#a50026'],
        data: [],
    }
})

const addDataRow = () => {
    if (!config.value.data) {
        config.value.data = []
    }
    config.value.data.push([116.405285, 39.904989, 100])
}

const removeDataRow = (index) => {
    config.value.data.splice(index, 1)
}
</script>

<style scoped lang="scss">
.v-heatmap-attr {
  .color-range {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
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
