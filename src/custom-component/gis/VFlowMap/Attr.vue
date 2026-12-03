<template>
    <div class="v-flowmap-attr">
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

            <el-collapse-item title="动画设置" name="animation">
                <el-form label-width="80px" size="small">
                    <el-form-item label="动画周期">
                        <el-slider
                            v-model="config.animationDuration"
                            :min="2"
                            :max="10"
                            :step="0.5"
                        />
                    </el-form-item>

                    <el-form-item label="线条颜色">
                        <el-color-picker v-model="config.lineColor" />
                    </el-form-item>

                    <el-form-item label="线条宽度">
                        <el-slider
                            v-model="config.lineWidth"
                            :min="0.5"
                            :max="5"
                            :step="0.5"
                        />
                    </el-form-item>

                    <el-form-item label="线条透明度">
                        <el-slider
                            v-model="config.lineOpacity"
                            :min="0.1"
                            :max="1"
                            :step="0.1"
                        />
                    </el-form-item>

                    <el-form-item label="弯曲程度">
                        <el-slider
                            v-model="config.curveness"
                            :min="0"
                            :max="0.5"
                            :step="0.05"
                        />
                    </el-form-item>

                    <el-form-item label="点位大小">
                        <el-slider v-model="config.symbolSize" :min="4" :max="15" />
                    </el-form-item>
                </el-form>
            </el-collapse-item>

            <el-collapse-item title="城市数据" name="points">
                <el-button type="primary" size="small" @click="showPointEditor = true">
                    配置城市点位
                </el-button>

                <div v-if="config.points?.length" class="data-preview">
                    <p>已配置 {{ config.points.length }} 个城市</p>
                </div>
            </el-collapse-item>

            <el-collapse-item title="路线数据" name="lines">
                <el-button type="primary" size="small" @click="showLineEditor = true">
                    配置迁徙路线
                </el-button>

                <div v-if="config.lines?.length" class="data-preview">
                    <p>已配置 {{ config.lines.length }} 条路线</p>
                </div>
            </el-collapse-item>
        </el-collapse>

        <el-dialog v-model="showPointEditor" title="配置城市点位" width="700px">
            <el-table
                :data="config.points"
                border
                size="small"
                max-height="400"
            >
                <el-table-column prop="name" label="城市名称" width="120">
                    <template #default="{ row }">
                        <el-input v-model="row.name" size="small" />
                    </template>
                </el-table-column>
                <el-table-column label="经度" width="120">
                    <template #default="{ row }">
                        <el-input-number
                            v-model="row.coords[0]"
                            :precision="4"
                            size="small"
                            style="width: 100%"
                        />
                    </template>
                </el-table-column>
                <el-table-column label="纬度" width="120">
                    <template #default="{ row }">
                        <el-input-number
                            v-model="row.coords[1]"
                            :precision="4"
                            size="small"
                            style="width: 100%"
                        />
                    </template>
                </el-table-column>
                <el-table-column label="操作" width="80">
                    <template #default="{ $index }">
                        <el-button
                            type="danger"
                            size="small"
                            link
                            @click="removePoint($index)"
                        >
                            删除
                        </el-button>
                    </template>
                </el-table-column>
            </el-table>
            <template #footer>
                <el-button size="small" @click="addDefaultPoint">添加示例</el-button>
                <el-button type="primary" size="small" @click="showPointEditor = false">确定</el-button>
            </template>
        </el-dialog>

        <el-dialog v-model="showLineEditor" title="配置迁徙路线" width="800px">
            <el-table
                :data="config.lines"
                border
                size="small"
                max-height="400"
            >
                <el-table-column prop="fromName" label="起点名称" width="100">
                    <template #default="{ row }">
                        <el-input v-model="row.fromName" size="small" />
                    </template>
                </el-table-column>
                <el-table-column prop="toName" label="终点名称" width="100">
                    <template #default="{ row }">
                        <el-input v-model="row.toName" size="small" />
                    </template>
                </el-table-column>
                <el-table-column label="起点坐标" width="150">
                    <template #default="{ row }">
                        <div style="display: flex; gap: 4px;">
                            <el-input-number
                                v-model="row.coords[0][0]"
                                :precision="4"
                                :controls="false"
                                size="small"
                                style="flex: 1"
                            />
                            <el-input-number
                                v-model="row.coords[0][1]"
                                :precision="4"
                                :controls="false"
                                size="small"
                                style="flex: 1"
                            />
                        </div>
                    </template>
                </el-table-column>
                <el-table-column label="终点坐标" width="150">
                    <template #default="{ row }">
                        <div style="display: flex; gap: 4px;">
                            <el-input-number
                                v-model="row.coords[1][0]"
                                :precision="4"
                                :controls="false"
                                size="small"
                                style="flex: 1"
                            />
                            <el-input-number
                                v-model="row.coords[1][1]"
                                :precision="4"
                                :controls="false"
                                size="small"
                                style="flex: 1"
                            />
                        </div>
                    </template>
                </el-table-column>
                <el-table-column prop="value" label="流量值" width="80">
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
                            @click="removeLine($index)"
                        >
                            删除
                        </el-button>
                    </template>
                </el-table-column>
            </el-table>
            <template #footer>
                <el-button size="small" @click="addDefaultLine">添加示例</el-button>
                <el-button type="primary" size="small" @click="showLineEditor = false">确定</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useMainStore } from '@/store'

const store = useMainStore()
const activeCollapse = ref(['basic', 'animation'])
const showPointEditor = ref(false)
const showLineEditor = ref(false)

const config = computed(() => {
    return store.curComponent?.propValue || {
        title: '人口迁徙',
        mapName: 'china',
        roam: true,
        zoom: 1.2,
        center: [104.195397, 35.86166],
        animationDuration: 6,
        lineColor: '#fff',
        lineWidth: 1.5,
        lineOpacity: 0.6,
        curveness: 0.3,
        symbolSize: 8,
        pointColor: '#fff',
        points: [],
        lines: [],
    }
})

const addDefaultPoint = () => {
    if (!config.value.points) {
        config.value.points = []
    }
    config.value.points.push({
        name: `城市${config.value.points.length + 1}`,
        coords: [116.405285 + Math.random() * 20 - 10, 39.904989 + Math.random() * 20 - 10],
    })
}

const removePoint = (index) => {
    config.value.points.splice(index, 1)
}

const addDefaultLine = () => {
    if (!config.value.lines) {
        config.value.lines = []
    }
    config.value.lines.push({
        fromName: '北京',
        toName: '上海',
        coords: [[116.46, 39.92], [121.48, 31.22]],
        value: 100,
    })
}

const removeLine = (index) => {
    config.value.lines.splice(index, 1)
}
</script>

<style scoped lang="scss">
.v-flowmap-attr {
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
