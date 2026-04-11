import 'dotenv/config'
import express from 'express'
import cors from 'cors'

const app = express()

app.use(cors())
app.use(express.json())

const config = {
    provider: process.env.AI_PROVIDER || 'anthropic',
    model: process.env.AI_MODEL || 'claude-3-5-sonnet-20241022',
    apiKey: process.env.AI_API_KEY || process.env.ANTHROPIC_API_KEY || '',
    baseUrl: process.env.AI_BASE_URL || '',
    maxTokens: parseInt(process.env.AI_MAX_TOKENS) || 4096,
    temperature: parseFloat(process.env.AI_TEMPERATURE) || 0.7,
}

const SYSTEM_PROMPT = `你是一个低代码大屏配置生成器。根据用户需求生成 Vue 组件配置。

输出格式要求（严格的 JSON 数组，不要任何其他内容）：
[
  {
    "component": "VChart",
    "label": "图表",
    "propValue": {
      "chart": "VChart",
      "option": {
        "title": { "text": "标题", "show": true },
        "legend": { "show": true },
        "tooltip": { "show": true, "trigger": "item" },
        "xAxis": { "show": true, "data": ["A", "B", "C"] },
        "yAxis": { "show": true },
        "series": { "type": "bar", "name": "数据", "data": [1, 2, 3] }
      }
    },
    "style": { "rotate": 0, "opacity": 1, "width": 400, "height": 300, "left": 100, "top": 100 }
  }
]

可用组件类型：
- VChart: 图表（bar 柱状图、line 折线图、pie 饼图、scatter 散点图）
- VText: 文字
- Picture: 图片
- VButton: 按钮
- VTable: 表格
- RectShape: 矩形
- CircleShape: 圆形
- LineShape: 直线

样式规范：
- 使用 style 结构：rotate, opacity, width, height, left, top
- 组件位置（left, top）不要重叠，合理布局
- 配色协调，符合现代设计风格
- 建议使用圆角（borderRadius: 8）和阴影增强层次

请确保：
1. 只输出 JSON，不要任何其他内容
2. 所有字段使用双引号
3. 不要包含注释
4. 确保 JSON 格式正确可解析
5. 每个组件必须包含：component, label, propValue, style, animations, events, groupStyle, isLock, collapseName, linkage, icon, id 字段`

async function callAnthropic(prompt) {
    const Anthropic = (await import('@anthropic-ai/sdk')).default
    const client = new Anthropic({ apiKey: config.apiKey })
    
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
                error: 'prompt 是必需的' 
            })
        }

        if (!config.apiKey) {
            return res.status(500).json({
                success: false,
                error: '未配置 API Key，请在 .env 文件中设置 AI_API_KEY'
            })
        }

        console.log('收到生成请求:', prompt)
        console.log('使用配置:', {
            provider: config.provider,
            model: config.model,
            baseUrl: config.baseUrl || '(默认)',
        })

        const aiContent = await generateContent(prompt)
        console.log('AI 响应:', aiContent)
        
        const jsonMatch = aiContent.match(/\[[\s\S]*\]/)
        if (!jsonMatch) {
            throw new Error('AI 响应格式错误，未找到 JSON 数组')
        }

        const components = JSON.parse(jsonMatch[0])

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

app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok',
        config: {
            provider: config.provider,
            model: config.model,
            hasApiKey: !!config.apiKey,
        }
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
    console.log(`📋 当前配置:`)
    console.log(`   - Provider: ${config.provider}`)
    console.log(`   - Model: ${config.model}`)
    console.log(`   - API Key: ${config.apiKey ? '已配置' : '未配置'}`)
    if (config.baseUrl) {
        console.log(`   - Base URL: ${config.baseUrl}`)
    }
})
