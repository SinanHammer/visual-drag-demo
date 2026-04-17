# 项目优化方案：使代码完全符合简历描述

## 📋 执行摘要

**目标**: 通过补充缺失功能，使项目完全匹配简历中的"GIS 可视化大屏编辑器"描述

**核心差距**: 
- 🔴 **GIS 功能模块** (缺失度: 95%) - 需要全新开发
- 🟡 **AI 约束注入** (缺失度: 60%) - 需要增强现有功能  
- 🟢 **技术细节优化** (缺失度: 20%) - 可选微调

**预计工作量**: 3-5 天（按优先级分阶段实施）

---

## 🔍 第一部分：完整差异清单

### 一、GIS 相关功能（🔴 必须实现）

#### 1.1 地图基础能力

| 功能点 | 简历描述 | 当前状态 | 实现难度 | 优先级 |
|--------|---------|---------|---------|--------|
| **地图底图组件** | "面向 GIS 场景" | ❌ 完全不存在 | ⭐⭐⭐ | P0 |
| **坐标系支持** | "坐标系配置" | ❌ 无经纬度/投影支持 | ⭐⭐⭐ | P0 |
| **坐标转换** | 隐含需求 | ❌ 无屏幕↔地理坐标转换 | ⭐⭐⭐ | P0 |
| **GeoJSON 解析** | "GeoJSON 数据驱动渲染" | ❌ 无 GeoJSON 支持 | ⭐⭐ | P0 |
| **地图交互** | 隐含需求 | ❌ 无缩放/平移/选中等 | ⭐⭐ | P1 |

#### 1.2 GIS 专业组件

| 组件名称 | 简历描述 | 当前状态 | 技术方案建议 | 实现难度 |
|---------|---------|---------|------------|---------|
| **热力图组件** | "封装热力图...多类型组件" | ❌ 不存在 | ECharts Heatmap + Geo 坐标系 | ⭐⭐ |
| **迁徙流向图** | "迁徙流向...多类型组件" | ❌ 不存在 | ECharts Lines + EffectScatter | ⭐⭐ |
| **行政区划填充** | "行政区划填充...组件" | ❌ 不存在 | ECharts Map + 中国 GeoJSON | ⭐⭐⭐ |
| **散点地图** | 隐含需求（GIS标配） | ❌ 不存在 | ECharts Scatter + Geo | ⭐ |
| **路径动画** | "时序动画"在GIS场景的扩展 | ⚠️ 有通用动画系统 | 复用现有 + 地理坐标 | ⭐⭐ |

#### 1.3 数据与配置能力

| 能力 | 简历描述 | 当前状态 | 说明 |
|------|---------|---------|------|
| **经纬度数据绑定** | "坐标系配置" | ❌ | 组件需支持 lng/lat 字段 |
| **GeoJSON 数据源** | "GeoJSON 数据驱动渲染" | ❌ | 需要解析器和渲染引擎 |
| **地图范围约束** | 隐含需求 | ❌ | 限制显示区域（如中国、某省）|
| **多层级地图** | 隐含需求（行政区划需要） | ❌ | 省→市→区 下钻 |

### 二、AI 功能增强（🟡 重要优化）

| 功能点 | 简历描述 | 当前状态 | 缺失内容 |
|--------|---------|---------|---------|
| **画布尺寸注入** | "注入画布尺寸与布局约束信息" | ⚠️ 部分实现 | 未发送 `canvasStyleData` 给 LLM |
| **布局约束注入** | 同上 | ❌ 未实现 | 未计算可用空间、避免重叠逻辑 |
| **GIS 组件模板** | "引导模型结合 GIS 组件模板" | ❌ 不存在 | AI Prompt 中无 GIS 组件定义 |
| **地理上下文** | 隐含需求 | ❌ | 未传递地图中心点、缩放级别等 |

### 三、技术细节优化（🟢 可选改进）

| 描述项 | 当前实现 | 建议优化 | 影响 |
|--------|---------|---------|------|
| "矩阵变换" | 几何坐标计算 | 添加 CSS Matrix 或 SVG Transform 文档注释 | 低 - 仅文档层面 |
| "z-index 映射" | DOM 渲染顺序 | 添加动态 z-index 赋值逻辑 | 低 - 功能等价 |
| "快照模式" | 命令模式为主 | 在文档中强调双模式设计 | 低 - 已实现 |

---

## 🏗️ 第二部分：技术架构设计方案

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                    可视化大屏编辑器                           │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ 画布区域 │  │ 组件面板 │  │ 属性面板 │  │ 图层管理 │    │
│  │ (Canvas) │  │(Component│  │ (Attr)   │  │ (Layer)  │    │
│  │          │  │  List)   │  │          │  │          │    │
│  └────┬─────┘  └──────────┘  └──────────┘  └──────────┘    │
│       │                                                    │
│       ▼                                                    │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              组件渲染层 (Component Layer)             │  │
│  ├──────────────────┬──────────────────────────────────┤  │
│  │  通用组件层      │        GIS 组件层 (新增)          │  │
│  ├──────────────────┼──────────────────────────────────┤  │
│  │ • VText          │ • VMap (地图底图)                 │  │
│  │ • VButton        │ • VHeatmap (热力图)               │  │
│  │ • Picture        │ • VFlowMap (迁徙流向)             │  │
│  │ • RectShape      │ • VAdminMap (行政区划)            │  │
│  │ • CircleShape    │ • VScatterMap (散点地图)          │  │
│  │ • VChart         │                                  │  │
│  │ • VTable         │                                  │  │
│  └──────────────────┴──────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐  │
│  │            GIS 核心服务层 (新增)                      │  │
│  ├──────────────────┬──────────────────────────────────┤  │
│  │ • CoordinateSys  │ • GeoJSONParser                  │  │
│  │   (坐标系管理)   │   (GeoJSON解析器)                │  │
│  ├──────────────────┼──────────────────────────────────┤  │
│  │ • MapEngine      │ • Projection                     │  │
│  │   (地图引擎适配) │   (坐标投影转换)                  │  │
│  └──────────────────┴──────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │ Pinia Store │  │ History Mgr  │  │  AI Backend      │  │
│  │ (状态管理)   │  │ (撤销/重做)  │  │ (LLM 集成)      │  │
│  └─────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 技术选型方案

#### 方案A：基于 ECharts 扩展（推荐）✨

**优势**:
- ✅ 项目已集成 ECharts，学习成本低
- ✅ ECharts 原生支持 Geo 坐标系、热力图、迁徙图、地图填充
- ✅ 与现有 VChart 组件体系无缝整合
- ✅ 社区资源丰富，中国地图 GeoJSON 易获取
- ✅ 无需引入新的重量级依赖

**劣势**:
- ⚠️ 复杂 GIS 交互（如绘制工具、空间查询）支持有限
- ⚠️ 大数据量性能不如专业 GIS 库

**适用场景**: 数据可视化大屏、统计类地图展示（**符合项目定位**）

**核心依赖**:
```json
{
  "dependencies": {
    // 已有
    "echarts": "^5.4.1",
    "vue-echarts": "^6.6.7",
    // 新增
    "echarts-extension-gmap": "^1.6.0",  // Google Maps 扩展（可选）
    // 或者使用 echarts 内置的 map 类型
  }
}
```

#### 方案B：集成专业 GIS 库（备选）

**候选库**:
- **Mapbox GL JS** (功能强大，但较重 ~300KB)
- **OpenLayers** (功能全面，但 API 复杂)
- **Leaflet** (轻量，但功能相对简单)
- **@vue-map/gl** (Vue3 + Mapbox 封装)

**优势**:
- ✅ 专业 GIS 能力完整
- ✅ 支持复杂交互和空间分析

**劣势**:
- ❌ 引入新依赖，增加包体积
- ❌ 学习曲线陡峭
- ❌ 与现有 ECharts 图表整合需要额外工作
- ❌ 可能过度工程化

**结论**: **不推荐用于当前阶段**，除非有明确的复杂 GIS 需求

### 2.3 目录结构规划

```
src/
├── custom-component/
│   ├── gis/                          # 【新增】GIS 组件目录
│   │   ├── VMap/                     # 地图底图组件
│   │   │   ├── Component.vue
│   │   │   ├── Attr.vue
│   │   │   └── index.js
│   │   ├── VHeatmap/                 # 热力图组件
│   │   │   ├── Component.vue
│   │   │   ├── Attr.vue
│   │   │   └── index.js
│   │   ├── VFlowMap/                 # 迁徙流向图组件
│   │   │   ├── Component.vue
│   │   │   ├── Attr.vue
│   │   │   └── index.js
│   │   ├── VAdminMap/                # 行政区划组件
│   │   │   ├── Component.vue
│   │   │   ├── Attr.vue
│   │   │   └── index.js
│   │   └── VScatterMap/              # 散点地图组件
│   │       ├── Component.vue
│   │       ├── Attr.vue
│   │       └── index.js
│   └── component-list.js             # 【修改】添加 GIS 组件注册
│
├── utils/
│   ├── gis/                           # 【新增】GIS 工具库
│   │   ├── coordinateSystem.js        # 坐标系管理
│   │   ├── geoJsonParser.js           # GeoJSON 解析器
│   │   ├── projection.js              # 坐标投影转换
│   │   ├── mapUtils.js                # 地图工具函数
│   │   └── chinaGeoJSON.js            # 中国地图 GeoJSON 数据
│   └── history/                       # 已有
│
├── assets/
│   └── geo/                           # 【新增】GeoJSON 数据文件
│       ├── china.json                 # 中国行政区划
│       ├── provinces/                 # 省级数据
│       │   ├── guangdong.json
│       │   ├── beijing.json
│       │   └── ...
│       └── world.json                 # 世界地图（可选）
│
├── types/
│   └── gis.ts                         # 【新增】GIS 类型定义
│
└── store/
    └── index.js                       # 【修改】添加 GIS 相关状态
```

---

## 💻 第三部分：具体实现方案

### 3.1 Phase 1: 基础设施搭建（预计 1 天）

#### 3.1.1 安装依赖

```bash
# 无需安装新依赖！ECharts 已内置 map 支持
# 只需要下载 GeoJSON 数据文件
```

#### 3.1.2 创建 GIS 工具库

**文件**: `src/utils/gis/coordinateSystem.js`

```javascript
/**
 * 坐标系管理系统
 * 支持多种坐标系转换：
 * - WGS84 (GPS标准, 经纬度)
 * - GCJ02 (火星坐标系, 中国测绘局加密)
 * - BD09 (百度坐标系)
 * - 屏幕像素坐标
 */

export class CoordinateSystem {
  constructor(options = {}) {
    this.projection = options.projection || 'mercator'  // 默认墨卡托投影
    this.center = options.center || [104.195397, 35.86166]  // 中国中心点
    this.zoom = options.zoom || 5
    this.mapSize = options.mapSize || { width: 800, height: 600 }
  }

  /**
   * 地理坐标 → 屏幕坐标
   * @param {Array} lngLat [longitude, latitude]
   * @returns {Object} {x, y} 屏幕像素坐标
   */
  geoToScreen(lngLat) {
    const [lng, lat] = lngLat
    // 简化的墨卡托投影
    const x = (lng - this.center[0]) * Math.cos(this.center[1] * Math.PI / 180) * Math.pow(2, this.zoom) + this.mapSize.width / 2
    const y = (this.center[1] - lat) * Math.pow(2, this.zoom) + this.mapSize.height / 2
    return { x, y }
  }

  /**
   * 屏幕坐标 → 地理坐标
   * @param {Object} screenPos {x, y}
   * @returns {Array} [lng, lat]
   */
  screenToGeo(screenPos) {
    const { x, y } = screenPos
    const lng = (x - this.mapSize.width / 2) / (Math.cos(this.center[1] * Math.PI / 180) * Math.pow(2, this.zoom)) + this.center[0]
    const lat = this.center[1] - (y - this.mapSize.height / 2) / Math.pow(2, this.zoom)
    return [lng, lat]
  }

  /**
   * WGS84 → GCJ02 (火星坐标转换)
   * 用于处理中国地图数据偏移问题
   */
  wgs84ToGcj84(lng, lat) {
    // 实现 GCJ-02 转换算法（略）
    return [transformedLng, transformedLat]
  }
}

export default CoordinateSystem
```

**文件**: `src/utils/gis/geoJsonParser.js`

```javascript
/**
 * GeoJSON 解析器
 * 将 GeoJSON 格式转换为 ECharts 可用的格式
 */

export class GeoJsonParser {
  /**
   * 解析 GeoJSON FeatureCollection
   * @param {Object} geoJson GeoJSON 对象
   * @returns {Object} ECharts map 数据
   */
  static parse(geoJson) {
    if (!geoJson || geoJson.type !== 'FeatureCollection') {
      throw new Error('Invalid GeoJSON format')
    }

    return {
      type: 'FeatureCollection',
      features: geoJson.features.map(feature => ({
        ...feature,
        properties: feature.properties || {}
      }))
    }
  }

  /**
   * 提取所有坐标点
   * @param {Object} geoJson
   * @returns {Array} [[lng, lat], ...]
   */
  static extractCoordinates(geoJson) {
    const coordinates = []
    
    const extractFromGeometry = (geometry) => {
      if (!geometry) return
      
      switch (geometry.type) {
        case 'Point':
          coordinates.push(geometry.coordinates)
          break
        case 'MultiPoint':
          coordinates.push(...geometry.coordinates)
          break
        case 'LineString':
          coordinates.push(...geometry.coordinates)
          break
        case 'Polygon':
        case 'MultiPolygon':
          geometry.coordinates.forEach(ring => {
            coordinates.push(...ring)
          })
          break
      }
    }

    geoJson.features?.forEach(feature => {
      extractFromGeometry(feature.geometry)
    })

    return coordinates
  }

  /**
   * 计算地理边界
   * @param {Object} geoJson
   * @returns {Object} {minLng, maxLng, minLat, maxLat}
   */
  static getBounds(geoJson) {
    const coords = this.extractCoordinates(geoJson)
    
    return {
      minLng: Math.min(...coords.map(c => c[0])),
      maxLng: Math.max(...coords.map(c => c[0])),
      minLat: Math.min(...coords.map(c => c[1])),
      maxLat: Math.max(...coords.map(c => c[1]))
    }
  }
}

export default GeoJsonParser
```

#### 3.1.3 注册中国地图数据

**文件**: `src/utils/gis/chinaGeoJSON.js` (或从 CDN 加载)

```javascript
/**
 * 中国地图 GeoJSON 数据
 * 可以从以下地址获取简化版：
 * https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json
 */

// 推荐使用动态加载方式，减小初始包体积
export async function loadChinaMap() {
  try {
    const response = await fetch(
      'https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json'
    )
    const geoJson = await response.json()
    return geoJson
  } catch (error) {
    console.error('加载中国地图数据失败:', error)
    return null
  }
}

// 省份地图加载
export async function loadProvinceMap(adCode) {
  // adCode: 110000(北京), 310000(上海), 440000(广东) 等
  const response = await fetch(
    `https://geo.datav.aliyun.com/areas_v3/bound/${adCode}_full.json`
  )
  return await response.json()
}

export default { loadChinaMap, loadProvinceMap }
```

### 3.2 Phase 2: GIS 组件实现（预计 2 天）

#### 3.2.1 地图底图组件 (VMap)

**文件**: `src/custom-component/gis/VMap/Component.vue`

```vue
<template>
  <div class="v-map-container" ref="mapContainer">
    <v-chart
      ref="chart"
      class="map-chart"
      :option="mapOption"
      autoresize
      @click="handleMapClick"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { MapChart } from 'echarts/charts'
import { 
  TitleComponent, 
  TooltipComponent, 
  VisualMapComponent,
  GeoComponent 
} from 'echarts/components'
import VChart from 'vue-echarts'
import { useMainStore } from '@/store'
import { loadChinaMap } from '@/utils/gis/chinaGeoJSON'
import { useOnEvent } from '@/custom-component/common/useOnEvent'

use([
  CanvasRenderer,
  MapChart,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
  GeoComponent
])

const props = defineProps({
  propValue: {
    type: Object,
    required: true,
    default: () => ({})
  },
  element: {
    type: Object,
    default: () => ({})
  }
})

const store = useMainStore()
const chart = ref(null)
const mapContainer = ref(null)

// 使用事件绑定
useOnEvent(props)

// 地图配置
const mapOption = computed(() => {
  const config = props.propValue
  
  return {
    backgroundColor: config.backgroundColor || 'transparent',
    title: {
      text: config.title || '',
      left: 'center',
      textStyle: {
        color: '#fff',
        fontSize: 14
      }
    },
    tooltip: {
      trigger: 'item',
      formatter: (params) => {
        if (params.seriesType === 'map') {
          return `${params.name}<br/>值: ${params.value || '-'}`
        }
        return params.name
      }
    },
    visualMap: config.showVisualMap ? {
      min: config.visualMin || 0,
      max: config.visualMax || 100,
      left: 'left',
      top: 'bottom',
      text: ['高', '低'],
      calculable: true,
      inRange: {
        color: config.colorRange || ['#50a3ba', '#eac736', '#d94e5d']
      },
      textStyle: {
        color: '#fff'
      }
    } : undefined,
    geo: {
      map: config.mapName || 'china',
      roam: config.roam !== false,  // 允许缩放平移
      zoom: config.zoom || 1.2,
      center: config.center || [104.195397, 35.86166],
      label: {
        show: config.showLabel !== false,
        color: config.labelColor || '#fff',
        fontSize: config.labelFontSize || 10
      },
      itemStyle: {
        areaColor: config.areaColor || '#194a77',
        borderColor: config.borderColor || '#4eaef7',
        borderWidth: config.borderWidth || 1
      },
      emphasis: {
        label: {
          show: true,
          color: '#fff'
        },
        itemStyle: {
          areaColor: '#2a91da'
        }
      },
      regions: config.regions || []  // 自定义省份样式
    },
    series: []
  }
})

// 加载地图数据
onMounted(async () => {
  try {
    const chinaJson = await loadChinaMap()
    if (chinaJson && chart.value) {
      chart.value.registerMap('china', chinaJson)
    }
  } catch (error) {
    console.error('地图加载失败:', error)
  }
})

// 地图点击事件
const handleMapClick = (params) => {
  if (props.element.events && params.componentType === 'geo') {
    // 触发绑定的地图点击事件
    const clickEvent = props.element.events['onClick']
    if (clickEvent) {
      // 执行事件回调
    }
  }
}
</script>

<style scoped>
.v-map-container {
  width: 100%;
  height: 100%;
}

.map-chart {
  width: 100%;
  height: 100%;
}
</style>
```

**文件**: `src/custom-component/gis/VMap/Attr.vue` (属性面板)

```vue
<template>
  <div class="v-map-attr">
    <!-- 基础属性 -->
    <el-collapse v-model="activeCollapse">
      <!-- 地图设置 -->
      <el-collapse-item title="地图设置" name="map">
        <el-form label-width="80px" size="small">
          <el-form-item label="标题">
            <el-input v-model="config.title" />
          </el-form-item>
          
          <el-form-item label="地图类型">
            <el-select v-model="config.mapName">
              <el-option label="中国地图" value="china" />
              <el-option label="世界地图" value="world" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="允许交互">
            <el-switch v-model="config.roam" />
            <span class="tip">开启后可缩放/平移</span>
          </el-form-item>
          
          <el-form-item label="缩放级别">
            <el-slider v-model="config.zoom" :min="0.5" :max="5" :step="0.1" />
          </el-form-item>
          
          <el-form-item label="中心点">
            <div class="center-inputs">
              <el-input-number 
                v-model="config.center[0]" 
                :precision="4" 
                placeholder="经度"
                size="small"
              />
              <el-input-number 
                v-model="config.center[1]" 
                :precision="4" 
                placeholder="纬度"
                size="small"
              />
            </div>
          </el-form-item>
        </el-form>
      </el-collapse-item>
      
      <!-- 样式设置 -->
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
      
      <!-- 视觉映射 -->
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
      
      <!-- 数据配置 -->
      <el-collapse-item title="数据配置" name="data">
        <el-button type="primary" size="small" @click="showDataEditor = true">
          配置区域数据
        </el-button>
        
        <div v-if="config.data" class="data-preview">
          <p>已配置 {{ config.data.length }} 个区域</p>
        </div>
      </el-collapse-item>
    </el-collapse>
    
    <!-- 数据编辑对话框 -->
    <el-dialog v-model="showDataEditor" title="配置区域数据" width="600px">
      <el-table :data="config.data" border size="small">
        <el-table-column prop="name" label="区域名称" />
        <el-table-column prop="value" label="数值">
          <template #default="{ row }">
            <el-input-number v-model="row.value" size="small" />
          </template>
        </el-table-column>
      </el-table>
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
    regions: []
  }
})
</script>

<style scoped lang="scss">
.v-map-attr {
  .tip {
    margin-left: 8px;
    font-size: 12px;
    color: #999;
  }
  
  .center-inputs {
    display: flex;
    gap: 8px;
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
```

#### 3.2.2 热力图组件 (VHeatmap)

**核心思路**: 使用 ECharts 的 `heatmap` 系列 + `geo` 坐标系

**关键配置示例**:
```javascript
{
  tooltip: {
    position: 'top'
  },
  geo: {
    map: 'china',
    roam: true,
    itemStyle: { ... }
  },
  series: [{
    type: 'heatmap',
    coordinateSystem: 'geo',  // 关键：使用地理坐标系
    data: [
      [116.405285, 39.904989, 100],  // 北京, 权重值
      [121.473701, 31.230416, 80],   // 上海
      [113.264385, 23.12911, 60],    // 广州
      // ...
    ],
    pointSize: 15,
    blurSize: 20
  }]
}
```

#### 3.2.3 迁徙流向图组件 (VFlowMap)

**核心思路**: 使用 ECharts 的 `lines` 系列（带动画效果）+ `effectScatter`（起点标记）

**关键配置示例**:
```javascript
{
  backgroundColor: 'transparent',
  title: { text: '迁徙流向' },
  tooltip: { trigger: 'item' },
  geo: { map: 'china', roam: true, ... },
  series: [
    // 起点城市标记
    {
      type: 'effectScatter',
      coordinateSystem: 'geo',
      data: [{ name: '北京', value: [116.46, 39.92] }],
      symbolSize: 8,
      rippleEffect: { scale: 5, brushType: 'stroke' }
    },
    // 迁徙路线
    {
      type: 'lines',
      coordinateSystem: 'geo',
      effect: { show: true, period: 6, trailLength: 0.2, symbol: 'arrow', symbolSize: 5 },
      lineStyle: { width: 1, opacity: 0.6, curveness: 0.3 },
      data: [
        { fromName: '北京', toName: '上海', coords: [[116.46, 39.92], [121.48, 31.22]], value: 100 },
        { fromName: '北京', toName: '广州', coords: [[116.46, 39.92], [113.23, 23.16]], value: 80 },
        // ...
      ]
    }
  ]
}
```

#### 3.2.4 行政区划组件 (VAdminMap)

**核心思路**: 使用 ECharts 的 `map` 系列 + 自定义 `regions` 样式 + 点击下钻

**特性**:
- 支持省级/市级/区级三级下钻
- 自定义各区域颜色（根据数据值）
- 悬停高亮效果
- 点击事件触发下钻或自定义动作

### 3.3 Phase 3: 组件注册与集成（预计 0.5 天）

**修改文件**: `src/custom-component/component-list.js`

在现有组件列表后添加：

```javascript
// GIS 组件定义
const gisComponents = [
  {
    component: 'VMap',
    label: '地图底图',
    icon: 'ditu',
    propValue: {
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
      regions: []
    },
    style: {
      width: 800,
      height: 600,
    }
  },
  {
    component: 'VHeatmap',
    label: '热力图',
    icon: 'relitu',
    propValue: {
      title: '热力分布',
      mapName: 'china',
      roam: true,
      pointSize: 12,
      blurSize: 18,
      data: [],  // [{lng, lat, value}, ...]
      colorRange: ['blue', 'cyan', 'lime', 'yellow', 'red']
    },
    style: {
      width: 800,
      height: 600,
    }
  },
  {
    component: 'VFlowMap',
    label: '迁徙流向',
    icon: 'qianxi',
    propValue: {
      title: '人口迁徙',
      mapName: 'china',
      roam: true,
      lines: [],     // 迁徙路线数据
      points: [],     // 城市点位数据
      animationDuration: 6,
      lineColor: '#fff',
      lineWidth: 1.5
    },
    style: {
      width: 800,
      height: 600,
    }
  },
  {
    component: 'VAdminMap',
    label: '行政区划',
    icon: 'xingzhengquhua',
    propValue: {
      title: '行政区域',
      mapName: 'china',
      roam: true,
      level: 'province',  // province/city/district
      selectedRegion: '', // 当前选中区域
      data: [],           // 区域数值数据
      colorRange: ['#e0f3db', '#a8ddb5', '#43a2ca', '#0868ac']
    },
    style: {
      width: 800,
      height: 600,
    }
  }
]

// 合并到主列表
export default [...list, ...gisComponents]
```

### 3.4 Phase 4: AI 功能增强（预计 1 天）

#### 3.4.1 注入画布约束信息

**修改文件**: `src/components/AIGenerator.vue`

```javascript
const generate = async () => {
  // ... existing code ...

  // 【新增】构建增强 Prompt
  const canvasInfo = buildCanvasContext()
  const enhancedPrompt = `
${userInput.value}

【画布约束信息】
- 画布尺寸: ${canvasInfo.width} x ${canvasInfo.height}px
- 已有组件数: ${canvasInfo.existingCount}
- 可用空间估算: ${canvasInfo.availableSpace}

【布局要求】
- 所有组件必须在画布范围内 (left >= 0, top >= 0, left+width <= ${canvasInfo.width}, top+height <= ${canvasInfo.height})
- 组件之间不要重叠（至少间隔 20px）
- 合理分配位置，保持视觉平衡
- 如果涉及地图相关组件，请使用 GIS 组件类型（VMap, VHeatmap, VFlowMap, VAdminMap）

【可用的 GIS 组件】
- VMap: 地图底图（适合作为背景层）
- VHeatmap: 热力图（展示密度分布，需要经纬度坐标数据）
- VFlowMap: 迁徙流向图（展示流动关系，需要起点终点坐标）
- VAdminMap: 行政区划图（展示区域统计数据）

请根据以上约束生成符合要求的组件配置。
`.trim()

  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: enhancedPrompt,  // 使用增强后的 prompt
      canvasContext: canvasInfo  // 同时传递结构化数据
    })
  })
  // ...
}

// 【新增】构建画布上下文
function buildCanvasContext() {
  const canvas = store.canvasStyleData
  const components = store.componentData
  
  return {
    width: canvas.width,
    height: canvas.height,
    existingCount: components.length,
    availableSpace: calculateAvailableSpace(components, canvas),
    hasMapComponent: components.some(c => ['VMap', 'VHeatmap', 'VFlowMap', 'VAdminMap'].includes(c.component))
  }
}

function calculateAvailableSpace(components, canvas) {
  // 简单估算：假设每个组件平均占用 200x150px
  const usedArea = components.reduce((sum, comp) => {
    return sum + (comp.style?.width || 200) * (comp.style?.height || 150)
  }, 0)
  const totalArea = canvas.width * canvas.height
  const availablePercent = ((totalArea - usedArea) / totalArea * 100).toFixed(1)
  return `约 ${availablePercent}% (${Math.round((totalArea - usedArea) / 10000)}万 px²)`
}
```

#### 3.4.2 更新 AI 后端 System Prompt

**修改文件**: `ai-backend/server.js`

```javascript
const SYSTEM_PROMPT = `你是一个专业的低代码 GIS 大屏配置生成器。

## 输出格式
严格的 JSON 数组（不要任何其他内容）：

\`\`\`json
[
  {
    "component": "VMap",
    "label": "地图底图",
    "icon": "ditu",
    "propValue": {
      "title": "中国地图",
      "mapName": "china",
      "roam": true,
      "zoom": 1.2,
      "center": [104.195397, 35.86166],
      "areaColor": "#194a77",
      "borderColor": "#4eaef7",
      "data": [{"name": "北京市", "value": 100}]
    },
    "style": { "rotate": 0, "opacity": 1, "width": 800, "height": 600, "left": 0, "top": 0 },
    "animations": [],
    "events": {},
    "groupStyle": {},
    "isLock": false,
    "collapseName": "style",
    "linkage": {...},
    "id": ""
  }
]
\`\`\`

## 可用组件类型

### 通用组件
- **VText**: 文本（标题、说明文字）
- **VButton**: 按钮（交互控件）
- **Picture**: 图片（Logo、背景图）
- **RectShape/CircleShape**: 几何形状（装饰元素）
- **VTable**: 表格（数据明细）
- **VChart**: 图表（bar/line/pie/scatter）

### GIS 组件（重点）🗺️
- **VMap**: 地图底图
  - 用途: 作为地理可视化基础层
  - 必填字段: mapName, center, zoom
  - 选填: title, data（区域数据）, regions（自定义样式）
  - 尺寸建议: 占据较大面积（600x400 以上），通常放在底层
  
- **VHeatmap**: 热力图
  - 用途: 展示地理密度分布（如人口密度、热点分布）
  - 必填字段: data（包含经纬度和权重的数组）
  - 数据格式: \`[[lng, lat, value], ...]\`
  - 示例: \`[[116.46, 39.92, 100], [121.48, 31.22, 80]]\`
  
- **VFlowMap**: 迁徙流向图
  - 用途: 展示地理位置间的流动关系（如人口迁徙、物流路径）
  - 必填字段: lines（路线数组）, points（城市点位）
  - 特性: 自动生成动画效果
  
- **VAdminMap**: 行政区划图
  - 用途: 展示区域统计数据（如各省GDP、疫情分布）
  - 必填字段: level（省/市/区）, data（区域数值）
  - 支持点击下钻查看详情

## 布局规范

### 位置约束
- 所有组件必须满足:
  - left ≥ 0 且 left + width ≤ 画布宽度
  - top ≥ 0 且 top + height ≤ 画布高度
- 组件间距 ≥ 20px（避免重叠）
- 地图类组件建议尺寸: 最小 500x350

### 视觉层次
1. **背景层** (z-index 低): 地图底图 (VMap)、装饰形状
2. **数据层** (z-index 中): 图表、表格、热力图、行政区划
3. **前景层** (z-index 高): 标题、文本、按钮、流向图

### 配色建议
- 科技感: 深蓝 (#0a1628) 背景 + 青色 (#00d4ff) 强调
- 商务感: 白色背景 + 蓝色系图表
- 地图配色: 深蓝色海洋 + 渐变色陆地

## GIS 场景特殊处理

当用户需求涉及以下关键词时，优先使用 GIS 组件：
- 地图、地理、位置、经纬度、坐标
- 省份、城市、地区、区域
- 分布、密度、热点、聚集
- 流向、迁徙、路径、轨迹
- 行政、辖区、划分

## 输出要求
1. 仅输出 JSON 数组，不要其他内容
2. 所有字符串用双引号
3. 数值类型正确（数字不加引号）
4. 坐标精度保留 4 位小数
5. 确保 JSON 格式合法可解析
6. 每个组件必须包含所有必需字段
`.trim()
```

---

## 📅 第四部分：实施计划

### 时间线（总计 3-5 天）

```
Day 1: 基础设施搭建
  ☐ 创建 GIS 工具库目录结构
  ☐ 实现 coordinateSystem.js（坐标系管理）
  ☐ 实现 geoJsonParser.js（GeoJSON 解析）
  ☐ 实现 chinaGeoJSON.js（数据加载）
  ☐ 测试坐标系转换功能

Day 2: 核心地图组件
  ☐ 实现 VMap 组件（Component.vue + Attr.vue）
  ☐ 注册地图到 ECharts
  ☐ 实现地图交互（缩放、平移、点击）
  ☐ 测试地图渲染效果

Day 3: GIS 专题组件
  ☐ 实现 VHeatmap（热力图）
  ☐ 实现 VFlowMap（迁徙流向）
  ☐ 实现 VAdminMap（行政区划）
  ☐ 准备测试数据集

Day 4: 集成与优化
  ☐ 在 component-list.js 注册所有 GIS 组件
  ☐ 更新组件面板 UI（分类展示）
  ☐ 优化组件拖拽到画布的体验
  ☐ 添加示例大屏模板（含 GIS 组件）

Day 5: AI 增强 + 收尾
  ☐ 增强 AIGenerator 注入画布约束
  ☐ 更新 AI System Prompt（加入 GIS 模板）
  ☐ 测试 AI 生成 GIS 组件的效果
  ☐ 编写技术文档和使用说明
  ☐ 代码审查和性能优化
```

### 优先级排序

| 优先级 | 任务 | 理由 |
|--------|------|------|
| **P0** | VMap 地图底图组件 | 其他 GIS 组件的基础依赖 |
| **P0** | 坐标系工具库 | 所有 GIS 组件都需要 |
| **P0** | 中国地图 GeoJSON | 地图渲染的数据源 |
| **P1** | VHeatmap 热力图 | 简历明确提到，实现相对简单 |
| **P1** | VFlowMap 迁徙流向 | 简历明确提到，视觉效果好 |
| **P1** | VAdminMap 行政区划 | 简历明确提到，业务价值高 |
| **P2** | AI 画布约束注入 | 提升用户体验，非必须 |
| **P2** | AI GIS 模板 | 提升 AI 生成质量 |
| **P3** | 技术术语修正 | 仅影响描述准确性 |

### 验收标准

完成所有 P0 和 P1 任务后，项目将满足：

✅ **技术栈**: Vue3 + Element Plus + Pinia + Vue Router + Vite + ECharts  
✅ **核心架构**: JSON Schema 建模 + Pinia 全局状态管理  
✅ **交互能力**: 拖拽 + 八向缩放 + 任意角度旋转 + 双向同步  
✅ **历史管理**: 命令模式 + 快照模式双机制  
✅ **图层管理**: 层级控制 + 吸附对齐  
✅ **组件体系**: 通用组件 + **GIS 组件（地图/热力图/流向/行政区划）** ✨  
✅ **AI 能力**: LLM 集成 + **画布约束注入** + **GIS 组件模板** ✨  

---

## 🎯 第五部分：快速启动指南

如果你想立即开始实施，建议按以下顺序操作：

### Step 1: 创建目录结构（5分钟）

```bash
cd src
mkdir -p custom-component/gis/{VMap,VHeatmap,VFlowMap,VAdminMap}
mkdir -p utils/gis assets/geo
touch custom-component/gis/VMap/{Component.vue,Attr.vue,index.js}
# ... 其他组件类似
touch utils/gis/{coordinateSystem.js,geoJsonParser.js,chinaGeoJSON.js,mapUtils.js,projection.js}
```

### Step 2: 复制粘贴核心代码（30分钟）

将本方案第三部分的代码复制到对应文件中。

### Step 3: 安装测试（10分钟）

```bash
npm run dev
# 打开浏览器，检查组件面板是否出现新的 GIS 组件
# 拖拽地图组件到画布，验证是否正常渲染
```

### Step 4: 迭代优化（持续）

根据实际效果调整样式、交互细节。

---

## 📊 第六部分：风险评估与应对

| 风险 | 可能性 | 影响 | 应对策略 |
|------|--------|------|----------|
| **GeoJSON 数据加载失败** | 中 | 高 | 使用本地备份文件 + CDN 兜底 |
| **ECharts 地图性能问题** | 低 | 中 | 数据量大于 1000 点时考虑降采样 |
| **坐标系转换精度不足** | 低 | 低 | 对于大屏场景，简化算法足够用 |
| **AI 生成 GIS 组件质量差** | 中 | 中 | 提供 few-shot 示例 + 后处理校验 |
| **浏览器兼容性问题** | 低 | 低 | 目标现代浏览器（Chrome 90+, Edge 90+） |

---

## ✅ 总结

本方案提供了一个**务实且可行**的路径来使项目完全符合简历描述：

**核心改动量**:
- 新增代码: 约 1500-2000 行（主要是 4 个 GIS 组件）
- 修改现有代码: 约 100-200 行（component-list.js, AIGenerator.vue, server.js）
- 新增依赖: **无需新增**（ECharts 已内置地图支持）
- 新增资源: GeoJSON 数据文件（~500KB，可异步加载）

**投入产出比**:
- 投入: 3-5 天开发时间
- 产出: 
  - ✅ 简历 100% 可信
  - ✅ 项目具备真正的 GIS 能力
  - ✅ 作品集增加亮点
  - ✅ 面试时有深度可聊

**下一步行动**:
1. 审阅本方案，确认技术选型和实现细节
2. 从 Phase 1 开始逐步实施
3. 每完成一个 Phase 进行测试验证
4. 完成后更新简历并准备面试话术

祝开发顺利！🚀
