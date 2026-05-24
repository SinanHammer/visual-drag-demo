# AI-Assisted Building Feature: Recommended Fixes

## 1. Component Validation Layer (PRIORITY 1: HIGH)

### Location: Create `src/utils/componentValidator.js`

```javascript
/**
 * Validates component against canvas constraints and existing components
 */

export const validateComponentBounds = (component, canvas) => {
    const { left = 0, top = 0, width = 200, height = 150 } = component.style || {}
    
    const errors = []
    
    // Check left boundary
    if (left < 0) {
        errors.push(`Component left position (${left}) cannot be negative`)
    }
    
    // Check top boundary
    if (top < 0) {
        errors.push(`Component top position (${top}) cannot be negative`)
    }
    
    // Check right boundary
    if (left + width > canvas.width) {
        errors.push(`Component exceeds canvas width: ${left} + ${width} > ${canvas.width}`)
    }
    
    // Check bottom boundary
    if (top + height > canvas.height) {
        errors.push(`Component exceeds canvas height: ${top} + ${height} > ${canvas.height}`)
    }
    
    return {
        isValid: errors.length === 0,
        errors,
        componentInfo: { left, top, width, height }
    }
}

export const checkCollision = (component1, component2) => {
    const c1 = component1.style
    const c2 = component2.style
    
    const left1 = c1?.left || 0
    const top1 = c1?.top || 0
    const right1 = left1 + (c1?.width || 200)
    const bottom1 = top1 + (c1?.height || 150)
    
    const left2 = c2?.left || 0
    const top2 = c2?.top || 0
    const right2 = left2 + (c2?.width || 200)
    const bottom2 = top2 + (c2?.height || 150)
    
    // Check if rectangles overlap
    return !(right1 < left2 || right2 < left1 || bottom1 < top2 || bottom2 < top1)
}

export const checkMinimumSpacing = (component1, component2, minSpacing = 20) => {
    const c1 = component1.style
    const c2 = component2.style
    
    const left1 = c1?.left || 0
    const top1 = c1?.top || 0
    const right1 = left1 + (c1?.width || 200)
    const bottom1 = top1 + (c1?.height || 150)
    
    const left2 = c2?.left || 0
    const top2 = c2?.top || 0
    const right2 = left2 + (c2?.width || 200)
    const bottom2 = top2 + (c2?.height || 150)
    
    // Check horizontal spacing
    let horizontalGap = Infinity
    if (right1 <= left2) {
        horizontalGap = left2 - right1
    } else if (right2 <= left1) {
        horizontalGap = left1 - right2
    } else {
        horizontalGap = 0 // Overlapping
    }
    
    // Check vertical spacing
    let verticalGap = Infinity
    if (bottom1 <= top2) {
        verticalGap = top2 - bottom1
    } else if (bottom2 <= top1) {
        verticalGap = top1 - bottom2
    } else {
        verticalGap = 0 // Overlapping
    }
    
    const minGap = Math.min(horizontalGap, verticalGap)
    return minGap >= minSpacing
}

export const validateComponentsAgainstExisting = (
    newComponents,
    existingComponents,
    canvas,
    minSpacing = 20
) => {
    const validationResults = []
    
    for (let i = 0; i < newComponents.length; i++) {
        const component = newComponents[i]
        const result = {
            index: i,
            componentId: component.id,
            isValid: true,
            errors: []
        }
        
        // Check bounds
        const boundsCheck = validateComponentBounds(component, canvas)
        if (!boundsCheck.isValid) {
            result.isValid = false
            result.errors.push(...boundsCheck.errors)
        }
        
        // Check collision with existing components
        for (const existing of existingComponents) {
            if (checkCollision(component, existing)) {
                result.isValid = false
                result.errors.push(`Overlaps with component: ${existing.label || existing.component}`)
            }
            
            if (!checkMinimumSpacing(component, existing, minSpacing)) {
                result.isValid = false
                result.errors.push(
                    `Less than ${minSpacing}px spacing from: ${existing.label || existing.component}`
                )
            }
        }
        
        // Check collision with other new components
        for (let j = i + 1; j < newComponents.length; j++) {
            if (checkCollision(component, newComponents[j])) {
                result.isValid = false
                result.errors.push(`Overlaps with generated component ${j}`)
            }
        }
        
        validationResults.push(result)
    }
    
    return validationResults
}

export const validateRequiredFields = (component) => {
    const errors = []
    
    // All components need these
    if (!component.component) errors.push('Missing component type')
    if (!component.label) errors.push('Missing label')
    if (!component.style) errors.push('Missing style object')
    
    // Component-specific validations
    switch (component.component) {
        case 'VMap':
            if (!component.propValue?.mapName) errors.push('VMap: Missing mapName')
            if (!Array.isArray(component.propValue?.center)) errors.push('VMap: Missing center coordinates')
            if (!component.propValue?.zoom) errors.push('VMap: Missing zoom level')
            break
        case 'VHeatmap':
            if (!Array.isArray(component.propValue?.data)) errors.push('VHeatmap: Missing data array')
            break
        case 'VFlowMap':
            if (!component.propValue?.lines && !component.propValue?.points) {
                errors.push('VFlowMap: Missing lines or points')
            }
            break
        case 'VChart':
            if (!component.propValue?.type) errors.push('VChart: Missing chart type')
            break
    }
    
    return {
        isValid: errors.length === 0,
        errors
    }
}
```

### Update `src/components/AIGenerator.vue`

```vue
<script setup>
import { ref } from 'vue'
import { ElMessage, ElDialog } from 'element-plus'
import { useMainStore } from '@/store'
import generateID from '@/utils/generateID'
import {
    validateComponentBounds,
    validateComponentsAgainstExisting,
    validateRequiredFields
} from '@/utils/componentValidator'

// ... existing code ...

const generate = async () => {
    if (!userInput.value.trim()) {
        ElMessage.warning('请输入需求描述')
        return
    }

    loading.value = true
    progress.value = 20
    loadingText.value = '正在调用 AI 服务...'

    try {
        const canvasInfo = buildCanvasContext()
        const enhancedPrompt = buildEnhancedPrompt(userInput.value, canvasInfo)

        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: enhancedPrompt, canvasContext: canvasInfo })
        })

        progress.value = 60
        loadingText.value = 'AI 正在生成配置...'

        if (!response.ok) {
            throw new Error(`请求失败 (${response.status})`)
        }

        const result = await response.json()
        if (!result.success) throw new Error(result.error)

        progress.value = 75
        loadingText.value = '验证组件配置...'

        // ✨ NEW: Validate components before insertion
        const validationResults = validateComponentsAgainstExisting(
            result.data,
            store.componentData,
            store.canvasStyleData,
            20 // minSpacing
        )

        // Check if all components are valid
        const invalidComponents = validationResults.filter(r => !r.isValid)
        if (invalidComponents.length > 0) {
            const errorMsg = invalidComponents
                .map(r => `Component ${r.index}: ${r.errors.join(', ')}`)
                .join('\n')
            throw new Error(`生成的组件无法满足画布约束:\n${errorMsg}`)
        }

        // ✨ NEW: Show preview dialog
        generatedComponents.value = result.data.map(comp => ({
            ...comp,
            id: generateID(),
            isPreview: true
        }))
        showPreviewDialog.value = true
        progress.value = 100

    } catch (error) {
        console.error('AI 生成失败:', error)
        progressStatus.value = 'exception'
        ElMessage.error('生成失败：' + error.message)
    } finally {
        setTimeout(() => {
            loading.value = false
            progress.value = 0
        }, 1000)
    }
}

// ✨ NEW: Preview and confirmation
const confirmGeneration = async () => {
    progress.value = 80
    loadingText.value = '正在添加到画布...'
    loading.value = true

    try {
        generatedComponents.value.forEach((component) => {
            // Normalize fields
            component.animations = component.animations || []
            component.events = component.events || {}
            if (Array.isArray(component.events)) component.events = {}
            component.groupStyle = component.groupStyle || {}
            component.isLock = component.isLock === undefined ? false : component.isLock
            component.collapseName = component.collapseName || 'style'

            if (!component.linkage || Object.keys(component.linkage).length === 0) {
                component.linkage = {
                    duration: 0,
                    data: [{ id: '', label: '', event: '', style: [{ key: '', value: '' }] }],
                }
            }

            component.style = { rotate: 0, opacity: 1, ...component.style }

            store.addComponent({
                component,
                index: store.componentData.length
            })
            store.recordSnapshot()
        })

        progress.value = 100
        progressStatus.value = 'success'
        ElMessage.success(`生成成功！已添加 ${generatedComponents.value.length} 个组件`)
        
        showPreviewDialog.value = false
        setTimeout(() => { dialogVisible.value = false }, 1000)

    } catch (error) {
        ElMessage.error('添加失败：' + error.message)
        progressStatus.value = 'exception'
    } finally {
        setTimeout(() => {
            loading.value = false
        }, 1000)
    }
}

const rejectGeneration = () => {
    showPreviewDialog.value = false
    generatedComponents.value = []
    ElMessage.info('已取消添加')
}
</script>
```

---

## 2. Retry Mechanism with Exponential Backoff (PRIORITY 3: MEDIUM)

### Location: Create `src/utils/apiRetry.js`

```javascript
/**
 * Retry utility with exponential backoff
 */

export const retryWithBackoff = async (
    fn,
    {
        maxRetries = 3,
        initialDelayMs = 1000,
        maxDelayMs = 10000,
        backoffMultiplier = 2,
        shouldRetry = (error) => true
    } = {}
) => {
    let lastError
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await fn()
        } catch (error) {
            lastError = error
            
            if (attempt === maxRetries - 1) {
                throw error
            }
            
            if (!shouldRetry(error, attempt)) {
                throw error
            }
            
            const delayMs = Math.min(
                initialDelayMs * Math.pow(backoffMultiplier, attempt),
                maxDelayMs
            )
            
            console.log(
                `Retry attempt ${attempt + 1}/${maxRetries} after ${delayMs}ms...`,
                error.message
            )
            
            await new Promise(resolve => setTimeout(resolve, delayMs))
        }
    }
    
    throw lastError
}

export const isRetryableError = (error, statusCode) => {
    // Network errors
    if (error.message.includes('Network')) return true
    if (error.message.includes('timeout')) return true
    if (error.message.includes('ECONNRESET')) return true
    if (error.message.includes('ETIMEDOUT')) return true
    
    // Server errors (5xx)
    if (statusCode >= 500) return true
    
    // Rate limiting
    if (statusCode === 429) return true
    
    // Don't retry client errors (4xx except 429)
    if (statusCode >= 400 && statusCode < 500) return false
    
    return false
}
```

### Update `ai-backend/server.js`

```javascript
import 'dotenv/config'
import express from 'express'
import cors from 'cors'

const app = express()
app.use(cors())
app.use(express.json())

// ... existing config ...

// Add retry wrapper
const withRetry = async (fn, maxRetries = 3) => {
    let lastError
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await fn()
        } catch (error) {
            lastError = error
            if (attempt < maxRetries - 1) {
                const delay = Math.pow(2, attempt) * 1000
                console.log(`AI API retry ${attempt + 1}/${maxRetries} after ${delay}ms:`, error.message)
                await new Promise(r => setTimeout(r, delay))
            }
        }
    }
    throw lastError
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
                error: '未配置 API Key'
            })
        }

        console.log('收到生成请求，开始调用 AI 服务...')

        // ✨ NEW: Retry wrapper
        const aiContent = await withRetry(() => generateContent(prompt), 3)
        
        const jsonMatch = aiContent.match(/\[[\s\S]*\]/)
        if (!jsonMatch) {
            throw new Error('AI 响应格式错误，未找到 JSON 数组')
        }

        const components = JSON.parse(jsonMatch[0])

        if (!Array.isArray(components)) {
            throw new Error('生成的配置必须是数组')
        }

        console.log('生成成功，组件数量:', components.length)
        res.json({ success: true, data: components })

    } catch (error) {
        console.error('AI 生成失败:', error)
        res.status(500).json({ 
            success: false,
            error: error.message || '生成失败，请稍后重试'
        })
    }
})
```

---

## 3. JSON Repair Attempts (PRIORITY 4: LOW)

### Location: Create `src/utils/jsonRepair.js`

```javascript
/**
 * Attempt to repair malformed JSON responses
 */

export const extractAndRepairJSON = (text) => {
    // Try direct parse first
    try {
        return JSON.parse(text)
    } catch {
        // Continue with repair attempts
    }

    // Try multiple patterns
    const patterns = [
        /\[[\s\S]*\]/, // Array
        /\{[\s\S]*\}/, // Object
        /\[\s*\{[\s\S]*\}\s*\]/, // Array of objects
    ]

    for (const pattern of patterns) {
        const match = text.match(pattern)
        if (match) {
            try {
                const extracted = match[0]
                // Try basic repairs
                let repaired = extracted
                    .replace(/,\s*\]/g, ']') // Remove trailing commas in arrays
                    .replace(/,\s*\}/g, '}') // Remove trailing commas in objects
                    .replace(/:\s*,/g, ': null,') // Fix missing values
                
                return JSON.parse(repaired)
            } catch {
                // Continue trying other patterns
            }
        }
    }

    throw new Error('Unable to extract or repair JSON from response')
}
```

---

## 4. Preview Component (PRIORITY 2: MEDIUM)

### Location: Create `src/components/AIPreview.vue`

```vue
<template>
    <el-dialog
        v-model="visible"
        title="预览生成的组件"
        width="90%"
        @close="$emit('close')"
    >
        <div class="preview-container">
            <div class="preview-canvas" :style="canvasStyle">
                <div
                    v-for="(component, index) in components"
                    :key="index"
                    class="preview-component"
                    :class="{ invalid: !componentStates[index].isValid }"
                    :style="getComponentStyle(component)"
                >
                    <div class="component-label">
                        {{ component.label || component.component }}
                    </div>
                    <div v-if="!componentStates[index].isValid" class="error-badge">
                        ⚠️
                    </div>
                </div>
            </div>

            <div v-if="hasErrors" class="errors-section">
                <el-alert title="检测到问题" type="error" :closable="false">
                    <div v-for="(errors, idx) in componentStates" :key="idx">
                        <div v-if="errors.errors.length > 0">
                            <strong>{{ components[idx].label || components[idx].component }}</strong>
                            <ul>
                                <li v-for="error in errors.errors" :key="error">
                                    {{ error }}
                                </li>
                            </ul>
                        </div>
                    </div>
                </el-alert>
            </div>
        </div>

        <template #footer>
            <span class="dialog-footer">
                <el-button @click="$emit('close')">取消</el-button>
                <el-button type="primary" :disabled="hasErrors" @click="$emit('confirm')">
                    {{ hasErrors ? '请修复问题' : '确认添加' }}
                </el-button>
            </span>
        </template>
    </el-dialog>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    visible: Boolean,
    components: Array,
    canvas: Object,
    componentStates: Array // Validation results
})

const emit = defineEmits(['close', 'confirm'])

const canvasStyle = computed(() => ({
    width: `${props.canvas?.width || 1200}px`,
    height: `${props.canvas?.height || 740}px`,
    border: '2px solid #ccc',
    position: 'relative',
    backgroundColor: '#f5f7fa'
}))

const getComponentStyle = (component) => {
    const style = component.style || {}
    return {
        left: `${style.left || 0}px`,
        top: `${style.top || 0}px`,
        width: `${style.width || 200}px`,
        height: `${style.height || 150}px`,
        position: 'absolute',
        border: '1px solid #409eff',
        backgroundColor: 'rgba(64, 158, 255, 0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    }
}

const hasErrors = computed(() => {
    return props.componentStates?.some(state => !state.isValid)
})
</script>

<style scoped>
.preview-container {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.preview-canvas {
    background: white;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    overflow: hidden;
}

.preview-component {
    border-radius: 4px;
    font-size: 12px;
    color: #333;
}

.preview-component.invalid {
    border-color: #f56c6c !important;
    background-color: rgba(245, 108, 108, 0.1) !important;
}

.component-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: 4px;
    text-align: center;
}

.error-badge {
    position: absolute;
    top: 2px;
    right: 2px;
    font-size: 16px;
}

.errors-section {
    max-height: 300px;
    overflow-y: auto;
}

.errors-section ul {
    margin: 8px 0 8px 20px;
    padding: 0;
    list-style: disc;
}

.errors-section li {
    color: #f56c6c;
    font-size: 12px;
}
</style>
```

---

## Implementation Checklist

- [ ] Create `src/utils/componentValidator.js`
- [ ] Update `src/components/AIGenerator.vue` with validation
- [ ] Create `src/utils/apiRetry.js`
- [ ] Update `ai-backend/server.js` with retry logic
- [ ] Create `src/utils/jsonRepair.js`
- [ ] Create `src/components/AIPreview.vue`
- [ ] Test with valid/invalid component configurations
- [ ] Test network error scenarios
- [ ] Test malformed AI responses
- [ ] Document new validation rules
- [ ] Add unit tests for validators

---

## Testing Scenarios

### Validation Testing

```javascript
// Test 1: Component outside canvas
const testComponent = {
    style: { left: 0, top: 0, width: 1500, height: 800 }
}
const canvas = { width: 1200, height: 740 }
// Should fail: width + left (1500) > canvas width (1200)

// Test 2: Component collision
const comp1 = { style: { left: 0, top: 0, width: 300, height: 300 } }
const comp2 = { style: { left: 200, top: 200, width: 300, height: 300 } }
// Should fail: components overlap

// Test 3: Minimum spacing
const comp3 = { style: { left: 0, top: 0, width: 100, height: 100 } }
const comp4 = { style: { left: 110, top: 0, width: 100, height: 100 } }
// Should fail: only 10px spacing (< 20px minimum)
```

### Network Error Testing

```javascript
// Simulate network timeouts
fetch = async () => {
    throw new Error('Network timeout')
}

// Should retry with exponential backoff
// Should succeed on retry 2
```

---

## Production Rollout Plan

1. **Phase 1**: Implement validation layer (1-2 days)
2. **Phase 2**: Add preview dialog (1-2 days)
3. **Phase 3**: Add retry mechanism (1 day)
4. **Phase 4**: Test thoroughly (2-3 days)
5. **Phase 5**: Deploy to production

Total estimated time: 1 week
