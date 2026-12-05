import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { parseAndValidateComponents } from '../src/utils/aiComponentValidation.js'

const app = express()

app.use(cors())
app.use(express.json({ limit: '1mb' }))

// /api/generate 限流：每 IP 固定窗口 60 秒 10 次（本地工具级，手写实现）
const RATE_LIMIT_MAX = 10
const RATE_LIMIT_WINDOW_MS = 60 * 1000
const rateLimitStore = new Map()

app.use('/api/generate', (req, res, next) => {
    const ip = req.ip || 'unknown'
    const now = Date.now()
    let entry = rateLimitStore.get(ip)
    if (!entry || now >= entry.resetAt) {
        entry = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS }
        rateLimitStore.set(ip, entry)
    }
    entry.count += 1
    if (entry.count > RATE_LIMIT_MAX) {
        return res.status(429).json({
            success: false,
            error: '请求过于频繁，请稍后再试',
        })
    }
    next()
})

// 请求体超限（express.json limit）返回 JSON 413；畸形 JSON 返回 400，覆盖默认的 HTML 错误页
app.use((err, req, res, next) => {
    if (err && err.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            error: '请求体过大（上限 1MB）',
        })
    }
    if (err && err.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            error: '请求体格式错误，请检查 JSON',
        })
    }
    next(err)
})

// 终态兜底：未预期错误返回通用 JSON 500，不落默认 handler 泄露 stack
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars -- Express 错误中间件须为 4 参签名
    console.error('❌ 未处理内部错误:', err)
    res.status(500).json({
        success: false,
        error: '内部服务错误，请稍后重试',
    })
})

const config = {
    provider: process.env.AI_PROVIDER || 'anthropic',
    model: process.env.AI_MODEL || 'claude-3-5-sonnet-20241022',
    apiKey: process.env.AI_API_KEY || process.env.ANTHROPIC_API_KEY || '',
    baseUrl: process.env.AI_BASE_URL || '',
    maxTokens: parseInt(process.env.AI_MAX_TOKENS) || 4096,
    temperature: parseFloat(process.env.AI_TEMPERATURE) || 0.7,
    timeoutMs: parseInt(process.env.AI_TIMEOUT_MS) || 60 * 1000,
}

const SYSTEM_PROMPT = `你是一个专业的低代码 GIS 大屏配置生成器。根据用户需求生成 Vue 组件配置。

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
    "linkage": {"duration": 0, "data": []},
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
  - 数据格式: [[lng, lat, value], ...]
  - 示例: [[116.46, 39.92, 100], [121.48, 31.22, 80]]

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
6. 每个组件必须包含所有必需字段`

/**
 * Retry wrapper for API calls with exponential backoff
 */
const withRetry = async (fn, maxRetries = 3) => {
    let lastError
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await fn()
        } catch (error) {
            lastError = error
            if (attempt < maxRetries - 1) {
                const delay = Math.pow(2, attempt) * 1000
                console.log(`🔄 AI API 重试 ${attempt + 1}/${maxRetries} 在 ${delay}ms 后:`, error.message)
                await new Promise(r => setTimeout(r, delay))
            }
        }
    }
    throw lastError
}

/**
 * Check if an error is retryable
 */
const isRetryableError = (error) => {
    const message = error.message.toLowerCase()
    
    // Network errors
    if (message.includes('network')) return true
    if (message.includes('timeout')) return true
    if (message.includes('econnreset')) return true
    if (message.includes('etimedout')) return true
    if (message.includes('enotfound')) return true
    if (message.includes('econnrefused')) return true
    
    // Temporary server errors
    if (message.includes('429')) return true // Rate limit
    if (message.includes('503')) return true // Service unavailable
    if (message.includes('504')) return true // Gateway timeout
    
    return false
}

async function callAnthropic(prompt) {
    const Anthropic = (await import('@anthropic-ai/sdk')).default
    const client = new Anthropic({ apiKey: config.apiKey, timeout: config.timeoutMs })
    
    const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens,
        messages: [{ role: 'user', content: prompt }],
        system: SYSTEM_PROMPT,
    })
    
    return response.content[0].text
}

async function callOpenAI(prompt) {
    const baseUrl = config.baseUrl || 'https://api.openai.com/v1'
    
    const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
            model: config.model,
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: prompt },
            ],
            max_tokens: config.maxTokens,
            temperature: config.temperature,
        }),
        signal: AbortSignal.timeout(config.timeoutMs),
    })
    
    if (!response.ok) {
        const error = await response.text()
        throw new Error(`OpenAI API 错误: ${error}`)
    }
    
    const data = await response.json()
    return data.choices[0].message.content
}

async function generateContent(prompt) {
    switch (config.provider.toLowerCase()) {
        case 'anthropic':
        case 'claude':
            return await callAnthropic(prompt)
        case 'openai':
        case 'gpt':
        case 'deepseek':
        case 'qwen':
        case 'zhipu':
        default:
            return await callOpenAI(prompt)
    }
}

app.post('/api/generate', async (req, res) => {
    try {
        const { prompt } = req.body
        
        if (!prompt) {
            return res.status(400).json({ 
                success: false,
                error: 'prompt 是必需的', 
            })
        }

        if (!config.apiKey) {
            return res.status(500).json({
                success: false,
                error: '未配置 API Key，请在 .env 文件中设置 AI_API_KEY',
            })
        }

        console.log('📝 收到生成请求:', prompt.substring(0, 100) + '...')
        console.log('⚙️ 使用配置:', {
            provider: config.provider,
            model: config.model,
            baseUrl: config.baseUrl || '(默认)',
        })

        // ✨ NEW: Retry wrapper for AI API calls
        const aiContent = await withRetry(() => generateContent(prompt), 3)
        console.log('✅ AI 响应:', aiContent.substring(0, 200) + '...')
        
        const components = parseAndValidateComponents(aiContent)

        console.log('✨ 生成成功，组件数量:', components.length)

        res.json({ 
            success: true,
            data: components, 
        })

    } catch (error) {
        // 错误二分：自有错误（校验失败等）返回具体文案；内部错误记全量日志、返回通用文案，不外泄细节
        console.error('❌ AI 生成失败:', error)
        const ownMessages = ['AI 响应必须是非空组件数组', '生成组件校验失败', '生成组件语义校验失败']
        const isOwnError = ownMessages.some((m) => error?.message?.startsWith(m))
        res.status(500).json({
            success: false,
            error: isOwnError ? error.message : '生成失败，请稍后重试',
        })
    }
})

app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok',
        config: {
            provider: config.provider,
            model: config.model,
            hasApiKey: !!config.apiKey,
        },
    })
})

app.get('/api/config', (req, res) => {
    res.json({
        provider: config.provider,
        model: config.model,
        maxTokens: config.maxTokens,
        temperature: config.temperature,
        baseUrl: config.baseUrl || '(使用默认)',
    })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
    console.log(`🚀 AI 后端服务运行在 http://localhost:${PORT}`)
    console.log('📋 当前配置:')
    console.log(`   - Provider: ${config.provider}`)
    console.log(`   - Model: ${config.model}`)
    console.log(`   - API Key: ${config.apiKey ? '已配置' : '未配置'}`)
    if (config.baseUrl) {
        console.log(`   - Base URL: ${config.baseUrl}`)
    }
})
