# AI 辅助大屏生成方案

## 📋 文档概述

本文档描述基于现有可视化拖拽项目，增加 AI 辅助大屏生成功能的完整技术方案。

---

## 一、项目背景

### 1.1 现有项目能力

当前项目是一个功能完善的可视化拖拽编辑器，具备：

- ✅ 拖拽式组件布局（文本、图片、图表、表格等）
- ✅ 组件属性配置（样式、数据、事件）
- ✅ ECharts 图表集成（柱状图、折线图、饼图等）
- ✅ 实时预览和代码导出
- ✅ Vuex 状态管理
- ✅ 组件联动和数据绑定

### 1.2 核心需求

**痛点**：用户需要手动拖拽组件、逐个配置属性，学习成本高，效率低（15-30 分钟/个大屏）

**目标**：通过 AI 实现"描述即生成"，用户只需用自然语言描述需求，AI 自动生成完整大屏配置（2-5 分钟/个）

---

## 二、技术方案

### 2.1 总体架构

```
┌─────────────────────────────────────────────────────────────┐
│  前端（Vue 2.7）            后端（Node.js Express）          │
│  ┌──────────────────┐      ┌──────────────────────┐        │
│  │                  │      │                      │        │
│  │  AIGenerator     │ ───→ │  POST /api/generate  │        │
│  │  组件对话框       │      │                      │        │
│  │                  │ ←─── │  调用 Anthropic API  │        │
│  │                  │      │  + 格式校验          │        │
│  └────────┬─────────┘      └──────────────────────┘        │
│           │                                                 │
│           ↓                                                 │
│  ┌──────────────────┐                                      │
│  │  Vuex Store      │                                      │
│  │  addComponent    │                                      │
│  └────────┬─────────┘                                      │
│           │                                                 │
│           ↓                                                 │
│  ┌──────────────────┐                                      │
│  │  画布渲染         │                                      │
│  │  VChart 组件      │                                      │
│  └──────────────────┘                                      │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 技术选型

| 层级 | 技术 | 说明 |
|-----|------|------|
| **前端框架** | Vue 2.7.14 | 保持现有项目技术栈 |
| **状态管理** | Vuex 3.6.2 | 复用现有 Store 结构 |
| **UI 组件** | Element UI 2.15 | 复用现有组件库 |
| **图表库** | ECharts 5.4 + vue-echarts 6.5 | 现有图表支持 |
| **后端框架** | Express 4.x | 轻量、简单、易部署 |
| **AI 服务** | Anthropic Claude 3.5 Sonnet | 强大的代码生成能力 |
| **部署方案** | 本地服务器 / 云服务器 | 灵活部署 |

---

## 三、核心实现

### 3.1 数据结构设计

#### 3.1.1 AI 生成格式（关键）

AI 生成的配置必须严格符合现有项目的组件数据结构：

```json
[
  {
    "id": "chart_001",
    "component": "VChart",
    "label": "图表",
    "propValue": {
      "option": {
        "title": {
          "text": "各区域销售额对比",
          "show": true
        },
        "tooltip": {
          "show": true,
          "trigger": "item"
        },
        "xAxis": {
          "show": true,
          "data": ["华东", "华南", "华北", "华西"]
        },
        "yAxis": {
          "show": true
        },
        "series": {
          "type": "bar",
          "name": "销售额",
          "data": [1200, 800, 700, 500],
          "itemStyle": {
            "color": "#3b82f6",
            "borderRadius": 5
          }
        }
      }
    },
    "style": {
      "rotate": 0,
      "opacity": 1,
      "width": 500,
      "height": 350,
      "left": 100,
      "top": 150,
      "borderRadius": 8
    },
    "animations": [],
    "events": {}
  }
]
```

#### 3.1.2 与现有数据结构的映射

```javascript
// 现有项目 component-list.js 中的结构
const component = {
  component: 'VChart',      // ← AI 生成
  label: '图表',            // ← AI 生成
  propValue: { option },    // ← AI 生成（核心）
  style: { width, height }, // ← AI 生成
  animations: [],           // ← AI 生成（可选）
  events: {}                // ← AI 生成（可选）
}

// 直接兼容，无需转换！
```

### 3.2 后端实现

#### 3.2.1 项目初始化

```bash
# 创建后端目录
mkdir ai-backend
cd ai-backend

# 初始化项目
npm init -y

# 安装依赖
npm install express cors dotenv @anthropic-ai/sdk

# 创建文件
touch server.js .env .gitignore
```

#### 3.2.2 后端核心代码（server.js）

```javascript
require('dotenv').config()
const express = require('express')
const cors = require('cors')
const Anthropic = require('@anthropic-ai/sdk')

const app = express()
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
})

app.use(cors())
app.use(express.json())

// 系统提示词 - 核心配置
const SYSTEM_PROMPT = `
你是一个低代码大屏配置生成器。根据用户需求生成 Vue 组件配置。

输出格式要求（严格的 JSON 数组，不要任何其他内容）：
[
  {
    "component": "VChart",
    "propValue": {
      "option": {
        "title": { "text": "标题", "show": true },
        "series": { "type": "bar", "data": [1,2,3] },
        "xAxis": { "data": ["A","B","C"] }
      }
    },
    "style": { "width": 400, "height": 300, "left": 100, "top": 100 }
  }
]

可用组件类型：
- VChart: 图表（bar 柱状图、line 折线图、pie 饼图、scatter 散点图）
- VText: 文字
- Picture: 图片
- VButton: 按钮
- VTable: 表格

样式规范：
- 使用 commonStyle 结构：rotate, opacity, width, height, left, top
- 组件位置（left, top）不要重叠
- 配色协调，符合现代设计风格
- 建议使用圆角（borderRadius: 8）和阴影增强层次

请确保：
1. 只输出 JSON，不要任何其他内容
2. 所有字段使用双引号
3. 不要包含注释
4. 确保 JSON 格式正确可解析
`

// AI 生成接口
app.post('/api/generate', async (req, res) => {
  try {
    const { prompt } = req.body
    
    if (!prompt) {
      return res.status(400).json({ 
        success: false,
        error: 'prompt 是必需的' 
      })
    }

    console.log('收到生成请求:', prompt)

    // 调用 Anthropic API
    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      messages: [{
        role: 'user',
        content: prompt
      }],
      system: SYSTEM_PROMPT
    })

    // 解析 AI 响应
    const aiContent = response.content[0].text
    console.log('AI 响应:', aiContent)
    
    // 清理响应，提取 JSON
    const jsonMatch = aiContent.match(/\[[\s\S]*\]/)
    if (!jsonMatch) {
      throw new Error('AI 响应格式错误，未找到 JSON 数组')
    }

    const components = JSON.parse(jsonMatch[0])

    // 校验基本格式
    if (!Array.isArray(components)) {
      throw new Error('生成的配置必须是数组')
    }

    console.log('生成成功，组件数量:', components.length)

    res.json({ 
      success: true,
      data: components 
    })

  } catch (error) {
    console.error('AI 生成失败:', error)
    res.status(500).json({ 
      success: false,
      error: error.message 
    })
  }
})

// 健康检查接口
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`🚀 AI 后端服务运行在 http://localhost:${PORT}`)
})
```

#### 3.2.3 环境变量配置（.env）

```bash
# Anthropic API Key（需要注册 https://console.anthropic.com 获取）
ANTHROPIC_API_KEY=***REMOVED***

# 服务端口
PORT=3001
```

#### 3.2.4 package.json 脚本

```json
{
  "name": "ai-backend",
  "version": "1.0.0",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "@anthropic-ai/sdk": "^0.27.0",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "express": "^4.18.2"
  },
  "devDependencies": {
    "nodemon": "^3.0.2"
  }
}
```

### 3.3 前端实现

#### 3.3.1 AI 对话框组件（src/components/AIGenerator.vue）

```vue
<template>
  <div class="ai-generator">
    <!-- AI 助手按钮 -->
    <el-button
      type="primary"
      icon="el-icon-magic-stick"
      @click="openDialog"
      size="small"
    >
      🤖 AI 辅助生成
    </el-button>

    <!-- 对话框 -->
    <el-dialog
      title="🤖 AI 辅助生成大屏"
      :visible.sync="dialogVisible"
      width="600px"
      :close-on-click-modal="false"
    >
      <div class="ai-content">
        <el-alert
          title="提示"
          type="info"
          :closable="false"
          show-icon
          class="mb-4"
        >
          请用自然语言描述你需要的大屏，例如：
          <br>
          <code>"创建一个销售监控大屏，需要展示各区域销售额对比（柱状图）、月度趋势（折线图）、产品占比（饼图），配色要求科技感蓝色系"</code>
        </el-alert>

        <el-form label-width="0">
          <el-form-item>
            <el-input
              type="textarea"
              v-model="userInput"
              :rows="6"
              placeholder="请输入你的需求描述..."
              @keydown.ctrl.enter="generate"
            />
          </el-form-item>
        </el-form>

        <!-- 生成进度 -->
        <div v-if="loading" class="loading">
          <el-progress :percentage="progress" :status="progressStatus" />
          <p class="loading-text">{{ loadingText }}</p>
        </div>
      </div>

      <span slot="footer" class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          @click="generate"
          :loading="loading"
        >
          ✨ 立即生成
        </el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { generateID } from '@/utils/generateID'

export default {
  name: 'AIGenerator',
  data() {
    return {
      dialogVisible: false,
      userInput: '',
      loading: false,
      progress: 0,
      progressStatus: undefined,
      loadingText: ''
    }
  },
  methods: {
    openDialog() {
      this.dialogVisible = true
      this.userInput = ''
      this.loading = false
      this.progress = 0
    },

    async generate() {
      if (!this.userInput.trim()) {
        this.$message.warning('请输入需求描述')
        return
      }

      this.loading = true
      this.progress = 20
      this.loadingText = '正在调用 AI 服务...'

      try {
        // 调用后端 API
        const response = await fetch('http://localhost:3001/api/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            prompt: this.userInput
          })
        })

        this.progress = 60
        this.loadingText = 'AI 正在生成配置...'

        const result = await response.json()

        this.progress = 80
        this.loadingText = '正在添加到画布...'

        if (result.success) {
          // 添加组件到画布
          result.data.forEach((component, index) => {
            // 生成唯一 ID
            component.id = generateID()
            
            // 添加默认属性（如果 AI 未生成）
            if (!component.animations) {
              component.animations = []
            }
            if (!component.events) {
              component.events = {}
            }

            // 添加到 Store
            this.$store.commit('addComponent', {
              component,
              index: this.$store.state.componentData.length
            })

            // 记录快照（支持撤销/重做）
            this.$store.commit('recordSnapshot')
          })

          this.progress = 100
          this.progressStatus = 'success'
          
          this.$message.success(`生成成功！已添加 ${result.data.length} 个组件`)
          
          // 延迟关闭对话框
          setTimeout(() => {
            this.dialogVisible = false
          }, 1000)
        } else {
          throw new Error(result.error)
        }

      } catch (error) {
        console.error('AI 生成失败:', error)
        this.progressStatus = 'exception'
        this.$message.error('生成失败：' + error.message)
      } finally {
        setTimeout(() => {
          this.loading = false
          this.progress = 0
        }, 1000)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.ai-generator {
  .ai-content {
    .mb-4 {
      margin-bottom: 16px;
    }

    code {
      background: #f5f7fa;
      padding: 2px 6px;
      border-radius: 4px;
      color: #3b82f6;
    }

    .loading {
      margin-top: 20px;

      .loading-text {
        text-align: center;
        margin-top: 10px;
        color: #666;
        font-size: 14px;
      }
    }
  }
}
</style>
```

#### 3.3.2 集成到编辑器（src/views/Home.vue）

```vue
<template>
  <div :class="!isDarkMode? 'home' : 'home dark'">
    <!-- 工具栏 -->
    <Toolbar>
      <!-- 在工具栏中添加 AI 按钮 -->
      <template slot="extra">
        <AIGenerator />
      </template>
    </Toolbar>

    <!-- ... 其他内容保持不变 ... -->
  </div>
</template>

<script>
import AIGenerator from '@/components/AIGenerator'

export default {
  components: {
    // ... 其他组件
    AIGenerator
  },
  // ... 其他配置
}
</script>
```

#### 3.3.3 Store 扩展（src/store/index.js）

```javascript
mutations: {
  // 新增：批量添加组件（用于 AI 生成）
  batchAddComponents(state, components) {
    components.forEach(component => {
      state.componentData.push(component)
    })
  },

  // ... 其他 mutations 保持不变
}
```

### 3.4 Prompt 工程（核心）

#### 3.4.1 基础 Prompt

```javascript
const prompt = `
你是一个低代码大屏配置生成器。根据用户需求生成 Vue 组件配置。

输出格式要求（严格的 JSON 数组，不要任何其他内容）：
[
  {
    "component": "VChart",
    "propValue": {
      "option": {
        "title": { "text": "标题", "show": true },
        "series": { "type": "bar", "data": [1,2,3] },
        "xAxis": { "data": ["A","B","C"] }
      }
    },
    "style": { "width": 400, "height": 300, "left": 100, "top": 100 }
  }
]

可用组件类型：
- VChart: 图表（bar 柱状图、line 折线图、pie 饼图、scatter 散点图）
- VText: 文字
- Picture: 图片
- VButton: 按钮
- VTable: 表格

请确保：
1. 只输出 JSON，不要任何其他内容
2. 所有字段使用双引号
3. 不要包含注释
4. 确保 JSON 格式正确可解析
5. 组件位置（left, top）不要重叠
6. 配色协调，符合现代设计风格
`
```

#### 3.4.2 优化技巧

1. **Few-shot Learning**：提供示例
```javascript
const examples = `
示例 1：
用户："创建一个简单的柱状图"
输出：[{"component":"VChart","propValue":{"option":{"title":{"text":"柱状图","show":true},"series":{"type":"bar","data":[10,20,30]},"xAxis":{"data":["A","B","C"]}}},"style":{"width":400,"height":300}}]

示例 2：
用户："创建一个销售大屏"
输出：[
  {"component":"VText","propValue":"销售监控大屏","style":{"width":600,"height":50,"fontSize":24,"fontWeight":"bold"}},
  {"component":"VChart","propValue":{"option":{"title":{"text":"销售趋势"},"series":{"type":"line","data":[100,150,200]}}},"style":{"width":400,"height":300}}
]
`
```

2. **分步生成**：复杂需求分多次调用
```javascript
// 第一次：生成布局结构
const layoutPrompt = "根据需求生成大屏布局，只包含组件类型和位置"

// 第二次：填充数据
const dataPrompt = "为以下组件配置示例数据：[...]"
```

---

## 四、使用流程

### 4.1 完整使用流程

```
1. 启动后端服务
   $ cd ai-backend
   $ npm start

2. 启动前端服务
   $ npm run dev

3. 打开浏览器 http://localhost:8080

4. 点击"🤖 AI 辅助生成"按钮

5. 输入需求描述
   "创建一个销售监控大屏，需要展示：
    - 各区域销售额对比（用柱状图）
    - 月度销售趋势（用折线图）
    - 产品类别占比（用饼图）
    配色要求：科技感蓝色系"

6. 点击"✨ 立即生成"

7. AI 生成中（2-3 秒）

8. 生成完成，组件自动添加到画布

9. 用户可以：
   - 拖拽调整位置
   - 点击组件修改属性
   - 继续对话优化："把柱状图改成横向的"
   - 保存配置

10. 预览和导出
```

### 4.2 典型用户场景

#### 场景 1：从零开始生成

```
用户：市场部经理，不会设计
需求：快速生成一个产品展示大屏

操作：
1. 输入："创建一个产品展示大屏，要有产品图片、价格、特点介绍，风格简洁现代"
2. 等待 3 秒
3. AI 生成：标题 + 图片轮播 + 价格卡片 + 特点列表
4. 微调：修改文案和图片
5. 完成：导出部署

耗时：5 分钟（传统方式需要 1 小时）
```

#### 场景 2：数据可视化

```
用户：数据分析师
需求：展示销售数据

操作：
1. 输入："展示 2024 年销售数据，包括月度趋势、区域对比、产品占比"
2. AI 生成：折线图 + 柱状图 + 饼图
3. 配置数据源：连接企业 API
4. 完成：实时数据大屏

耗时：10 分钟（传统方式需要 2 小时）
```

---

## 五、部署方案

### 5.1 开发环境

```bash
# 后端
cd ai-backend
npm run dev  # http://localhost:3001

# 前端
npm run dev  # http://localhost:8080
```

### 5.2 生产环境部署

#### 方案 A：云服务器部署

```bash
# 1. 购买云服务器（阿里云/腾讯云/AWS）

# 2. 部署后端
scp -r ai-backend user@server:/app/
ssh user@server
cd /app/ai-backend
npm install
npm start  # 或使用 PM2

# 3. 部署前端
npm run build
scp -r dist/ user@server:/var/www/html

# 4. 配置 Nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        root /var/www/html;
        index index.html;
    }

    location /api/ {
        proxy_pass http://localhost:3001;
    }
}
```

#### 方案 B：Docker 部署

```dockerfile
# Dockerfile.backend
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3001
CMD ["npm", "start"]

# Dockerfile.frontend
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

```bash
# 构建和运行
docker build -f Dockerfile.backend -t ai-backend .
docker build -f Dockerfile.frontend -t ai-frontend .

docker run -d -p 3001:3001 --name backend ai-backend
docker run -d -p 80:80 --name frontend ai-frontend
```

### 5.3 成本估算

| 项目 | 费用 | 说明 |
|-----|------|------|
| **云服务器** | ¥100-300/月 | 2 核 4G 基础配置 |
| **域名** | ¥60/年 | 可选 |
| **Anthropic API** | $0.015/次 | 按使用量计费 |
| **总计** | ¥150-400/月 | 可支持 1000+ 次生成/月 |

---

## 六、开发计划

### 阶段 1：MVP（2-3 天）

**目标**：验证可行性

- [ ] 后端基础框架搭建（0.5 天）
- [ ] AI 接口开发和测试（0.5 天）
- [ ] 前端对话框组件（0.5 天）
- [ ] 前后端联调（0.5 天）
- [ ] Prompt 优化（1 天）

**交付物**：可运行的原型

### 阶段 2：功能完善（3-5 天）

**目标**：提升用户体验

- [ ] 进度提示和加载动画（0.5 天）
- [ ] 错误处理和重试机制（0.5 天）
- [ ] 多轮对话支持（1 天）
- [ ] 生成历史记录（1 天）
- [ ] 模板保存和分享（1 天）
- [ ] UI/UX优化（1 天）

**交付物**：Beta 版本

### 阶段 3：生产就绪（5-7 天）

**目标**：生产环境部署

- [ ] 性能优化（1 天）
- [ ] 安全加固（1 天）
- [ ] 日志和监控（1 天）
- [ ] 文档编写（1 天）
- [ ] 测试和 Bug 修复（2 天）
- [ ] 部署上线（1 天）

**交付物**：生产版本

---

## 七、技术要点

### 7.1 关键技术挑战

#### 挑战 1：AI 生成格式的准确性

**问题**：AI 可能生成不符合格式的 JSON

**解决方案**：
```javascript
// 1. 严格的 System Prompt
const SYSTEM_PROMPT = "只输出 JSON，不要任何其他内容..."

// 2. 响应清理
const jsonMatch = aiContent.match(/\[[\s\S]*\]/)

// 3. 格式校验
if (!Array.isArray(components)) {
  throw new Error('格式错误')
}

// 4. 重试机制
async function generateWithRetry(prompt, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await generate(prompt)
    } catch (error) {
      if (i === maxRetries - 1) throw error
    }
  }
}
```

#### 挑战 2：组件位置重叠

**问题**：AI 生成的组件位置可能重叠

**解决方案**：
```javascript
// 方案 1：AI Prompt 中强调
"组件位置（left, top）不要重叠，保持合理间距"

// 方案 2：后端校验
function validatePositions(components) {
  const occupied = new Set()
  for (const comp of components) {
    const key = `${comp.style.left},${comp.style.top}`
    if (occupied.has(key)) {
      // 自动调整位置
      comp.style.top += 50
    }
    occupied.add(key)
  }
}

// 方案 3：前端自动布局
components.forEach((comp, index) => {
  comp.style.left = 100 + (index % 3) * 450
  comp.style.top = 150 + Math.floor(index / 3) * 400
})
```

#### 挑战 3：复杂需求理解

**问题**：用户需求可能模糊或不完整

**解决方案**：
```javascript
// 1. 引导式输入
const suggestions = [
  "创建一个销售监控大屏...",
  "生成一个产品展示页面...",
  "设计一个数据报表..."
]

// 2. 多轮对话
if (components.length === 0) {
  return "请提供更多细节，例如：需要哪些图表类型？展示什么数据？"
}

// 3. 提供预设模板
const templates = {
  sales: "销售监控大屏模板",
  marketing: "营销数据大屏模板",
  operation: "运营监控大屏模板"
}
```

### 7.2 性能优化

#### 优化 1：响应速度

```javascript
// 使用流式响应
const response = await anthropic.messages.create({
  model: 'claude-3-5-sonnet-20241022',
  max_tokens: 4096,
  stream: true  // 流式输出
})

// 前端实时显示进度
for await (const chunk of response) {
  progress += 10
  loadingText = '正在生成：' + chunk.content
}
```

#### 优化 2：缓存机制

```javascript
// 缓存常用配置
const cache = new Map()

app.post('/api/generate', async (req, res) => {
  const { prompt } = req.body
  
  // 检查缓存
  if (cache.has(prompt)) {
    return res.json({ success: true, data: cache.get(prompt) })
  }

  // 调用 AI
  const components = await generate(prompt)
  
  // 存入缓存
  cache.set(prompt, components)
  
  res.json({ success: true, data: components })
})
```

#### 优化 3：批量生成

```javascript
// 一次性生成多个页面
const multiPagePrompt = `
生成 3 个大屏页面：
1. 销售监控页
2. 用户分析页
3. 产品统计页

输出格式：
{
  "pages": [
    { "name": "销售监控", "components": [...] },
    { "name": "用户分析", "components": [...] }
  ]
}
`
```

---

## 八、测试方案

### 8.1 测试用例

#### 测试 1：基本功能

```javascript
describe('AI 生成测试', () => {
  it('应该生成有效的组件配置', async () => {
    const response = await fetch('http://localhost:3001/api/generate', {
      method: 'POST',
      body: JSON.stringify({
        prompt: '创建一个柱状图'
      })
    })
    
    const result = await response.json()
    
    expect(result.success).toBe(true)
    expect(Array.isArray(result.data)).toBe(true)
    expect(result.data[0]).toHaveProperty('component')
    expect(result.data[0]).toHaveProperty('propValue')
    expect(result.data[0]).toHaveProperty('style')
  })
})
```

#### 测试 2：错误处理

```javascript
it('应该处理空 prompt', async () => {
  const response = await fetch('http://localhost:3001/api/generate', {
    method: 'POST',
    body: JSON.stringify({ prompt: '' })
  })
  
  const result = await response.json()
  expect(result.success).toBe(false)
})
```

### 8.2 用户体验测试

```javascript
// 测试生成时间
it('应该在 5 秒内完成生成', async () => {
  const start = Date.now()
  await generate('创建一个销售大屏')
  const duration = Date.now() - start
  expect(duration).toBeLessThan(5000)
})

// 测试 UI 交互
it('应该显示加载进度', () => {
  const wrapper = mount(AIGenerator)
  wrapper.find('button').trigger('click')
  expect(wrapper.find('.el-progress').exists()).toBe(true)
})
```

---

## 九、安全考虑

### 9.1 API Key 保护

```javascript
// ✅ 正确：保存在后端 .env 文件
require('dotenv').config()
const apiKey = process.env.ANTHROPIC_API_KEY

// ❌ 错误：不要在前端暴露
const apiKey = 'sk-ant-xxx' // 绝对不要这样做！
```

### 9.2 请求频率限制

```javascript
const rateLimit = require('express-rate-limit')

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分钟
  max: 100 // 最多 100 次请求
})

app.use('/api/', limiter)
```

### 9.3 输入校验

```javascript
app.post('/api/generate', async (req, res) => {
  const { prompt } = req.body
  
  // 校验输入
  if (!prompt || prompt.length > 2000) {
    return res.status(400).json({ error: '无效的输入' })
  }
  
  // 过滤恶意内容
  const sanitizedPrompt = sanitize(prompt)
  
  // ... 继续处理
})
```

---

## 十、总结

### 10.1 核心价值

| 维度 | 传统方式 | AI 辅助方式 | 提升 |
|-----|---------|-----------|------|
| **上手时间** | 30 分钟 + | 0 学习成本 | ∞ |
| **配置速度** | 15-30 分钟 | 2-5 分钟 | 6-7 倍 |
| **专业度** | 依赖用户能力 | AI 专业建议 | 显著 |
| **修改成本** | 手动调整 | 对话式修改 | 极大 |

### 10.2 技术优势

- ✅ **零偏离** - 完全兼容现有项目架构
- ✅ **轻量级** - 后端仅需 2-3 天开发
- ✅ **快速验证** - 2-3 天出原型
- ✅ **易扩展** - 可逐步增加功能

### 10.3 商业价值

- 💰 **降低成本** - 减少开发人力投入
- 📈 **提高效率** - 业务需求快速落地
- 🎯 **差异化竞争** - AI 赋能传统低代码
- 🚀 **快速上线** - 1-2 周即可发布

### 10.4 下一步行动

1. **立即开始**（2-3 天）
   - 搭建后端框架
   - 开发前端组件
   - 验证可行性

2. **收集反馈**（1 周）
   - 内部测试
   - 优化 Prompt
   - 改进 UX

3. **正式发布**（2 周）
   - 生产部署
   - 文档完善
   - 推广使用

---

## 附录

### A. 相关资源

- [Anthropic API 文档](https://docs.anthropic.com/claude/reference)
- [Express 官方文档](https://expressjs.com/)
- [Vue 2 官方文档](https://v2.vuejs.org/)
- [ECharts 配置手册](https://echarts.apache.org/zh/option.html)

### B. 代码仓库结构

```
visual-drag-demo/
├── src/
│   ├── components/
│   │   └── AIGenerator.vue      # AI 对话框组件
│   ├── views/
│   │   └── Home.vue             # 集成 AI 按钮
│   └── store/
│       └── index.js             # 扩展 mutations
├── ai-backend/
│   ├── server.js                # 后端服务
│   ├── .env                     # 环境变量
│   └── package.json             # 依赖配置
└── AI 大屏生成方案.md            # 本文档
```

### C. 成本明细

```
开发成本：
- 后端开发：2-3 天
- 前端开发：1-2 天
- 测试优化：1-2 天
总计：4-7 天

运行成本（月）：
- 云服务器：¥200
- API 调用：¥100（约 1000 次）
- 域名：¥5
总计：¥305/月

人力成本：
- 1 个全栈开发
- 1 个产品经理（兼职）
- 1 个测试（兼职）
```

---

**文档版本**：v1.0  
**创建日期**：2024-01-15  
**最后更新**：2024-01-15  
**维护者**：开发团队
