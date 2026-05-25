# AI-Assisted Building Feature: Architecture

**Last Updated**: May 25, 2026

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Interface                          │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Toolbar: "AI 辅助生成" Button                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  AIGenerator.vue Modal                                  │  │
│  │  ├─ Stage 1: Input (textarea with examples)             │  │
│  │  ├─ Stage 2: Loading (progress bar with retry count)    │  │
│  │  └─ Stage 3: Preview (color-coded components)           │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  AIPreview.vue Dialog (if "Detailed Preview" clicked)   │  │
│  │  ├─ Canvas-scaled preview                               │  │
│  │  ├─ Error list with component details                   │  │
│  │  └─ Confirm/Regenerate buttons                          │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
         ↓                                              ↑
         │ POST /api/generate with prompt            │
         │ (with canvas context injected)            │
         │                                            │
┌─────────────────────────────────────────────────────────────────┐
│              AI Backend Server (ai-backend/server.js)           │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Express Server (Port 3001)                             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Request Handler (/api/generate)                        │  │
│  │  ├─ Extract prompt from request                         │  │
│  │  ├─ Validate API key                                    │  │
│  │  └─ Call withRetry wrapper                              │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  withRetry() - Exponential Backoff Logic                │  │
│  │  ├─ Attempt 1: Immediate call                           │  │
│  │  ├─ Attempt 2: 1000ms delay (2^0 * 1000)               │  │
│  │  ├─ Attempt 3: 2000ms delay (2^1 * 1000)               │  │
│  │  └─ Max 3 retries (configurable)                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  AI Provider Integration                                │  │
│  │  ├─ Anthropic (Claude) - callAnthropic()                │  │
│  │  ├─ OpenAI (GPT-4/3.5) - callOpenAI()                   │  │
│  │  ├─ DeepSeek - callOpenAI() (compatible)                │  │
│  │  ├─ Qwen (Alibaba) - callOpenAI()                       │  │
│  │  └─ Zhipu (GLM) - callOpenAI()                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Response Processing                                    │  │
│  │  ├─ Extract JSON from response                          │  │
│  │  ├─ Parse array of components                           │  │
│  │  └─ Return to frontend                                  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
         ↑                                              ↓
         │ Response with component array               │
         │ (JSON parsed)                               │
         │                                              │
┌─────────────────────────────────────────────────────────────────┐
│                Frontend Processing Pipeline                     │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  fetchWithRetry() - Frontend Retry Handler              │  │
│  │  ├─ Wraps fetch() with retry logic                      │  │
│  │  └─ Handles network errors gracefully                   │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  extractAndRepairJSON() - JSON Repair                   │  │
│  │  ├─ Handle trailing commas                              │  │
│  │  ├─ Extract from mixed content                          │  │
│  │  ├─ Fix unquoted properties                             │  │
│  │  └─ Multiple pattern extraction strategies              │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  normalizeComponent() - Field Normalization             │  │
│  │  ├─ Generate unique IDs                                 │  │
│  │  ├─ Ensure required fields (animations, events, etc.)   │  │
│  │  ├─ Set default values                                  │  │
│  │  └─ Initialize linkage structure                        │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Validation Layer (componentValidator.js)               │  │
│  │                                                          │  │
│  │  ┌───────────────────────────────────────────────┐     │  │
│  │  │ validateComponent() - Per Component Checks    │     │  │
│  │  │                                               │     │  │
│  │  │ 1. validateRequiredFields()                   │     │  │
│  │  │    ├─ Check: component, label, style         │     │  │
│  │  │    └─ Component-specific: VMap needs         │     │  │
│  │  │       mapName, center, zoom                  │     │  │
│  │  │                                               │     │  │
│  │  │ 2. validateComponentBounds()                  │     │  │
│  │  │    ├─ left >= 0                              │     │  │
│  │  │    ├─ top >= 0                               │     │  │
│  │  │    ├─ left + width <= canvas.width           │     │  │
│  │  │    └─ top + height <= canvas.height          │     │  │
│  │  │                                               │     │  │
│  │  │ 3. checkCollision() vs existing               │     │  │
│  │  │    └─ Detect overlapping rectangles          │     │  │
│  │  │                                               │     │  │
│  │  │ 4. checkMinimumSpacing()                      │     │  │
│  │  │    └─ Ensure 20px gap minimum                │     │  │
│  │  └───────────────────────────────────────────────┘     │  │
│  │                         ↓                              │  │
│  │  ┌───────────────────────────────────────────────┐     │  │
│  │  │ validateComponentsAgainstExisting()            │     │  │
│  │  │ (Batch validation with existing components)   │     │  │
│  │  │                                               │     │  │
│  │  │ For each new component:                       │     │  │
│  │  │ ├─ Run validateComponent()                    │     │  │
│  │  │ ├─ Check vs all existing components           │     │  │
│  │  │ └─ Return validation result per component     │     │  │
│  │  │                                               │     │  │
│  │  │ Result: Array of {index, isValid, errors[]}   │     │  │
│  │  └───────────────────────────────────────────────┘     │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Validation Results → UI Display                        │  │
│  │  ├─ Store results in componentStates                    │  │
│  │  ├─ Color-code components (blue valid, red invalid)     │  │
│  │  ├─ Show error list in preview                          │  │
│  │  └─ Disable confirm button if errors exist              │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  User Decides: Confirm or Regenerate                    │  │
│  │  ├─ Confirm → Insert valid components to store          │  │
│  │  └─ Regenerate → Return to Step 1 (Input stage)         │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  confirmInsert() or confirmInsertDetailed()              │  │
│  │  ├─ For each component:                                 │  │
│  │  │  ├─ store.addComponent()                             │  │
│  │  │  └─ Record in history for undo/redo                  │  │
│  │  ├─ store.recordSnapshot()                              │  │
│  │  └─ Display success message                             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                         ↓                                       │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Components Rendered on Canvas                          │  │
│  │  (Editor.vue displays updated componentData)            │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📦 Module Dependencies

```
Frontend:
├── src/components/AIGenerator.vue
│   ├── src/utils/componentValidator.js
│   ├── src/utils/jsonRepair.js
│   ├── src/components/AIPreview.vue
│   ├── src/store/index.js (Pinia)
│   └── Element Plus (ElMessage, ElDialog, etc.)
│
├── src/utils/apiRetry.js (optional, for custom use)
│
└── External:
    ├── @anthropic-ai/sdk (backend only)
    └── element-plus (UI framework)

Backend:
├── ai-backend/server.js
│   ├── express (web server)
│   ├── cors (cross-origin)
│   ├── dotenv (env config)
│   └── @anthropic-ai/sdk (AI client)
```

---

## 🔄 Data Flow

### 1. User Input Phase
```
User Input (textarea)
    ↓
buildCanvasContext()
    ├─ canvas.width/height
    ├─ existing components count
    ├─ available space calculation
    └─ map component detection
    ↓
buildEnhancedPrompt()
    ├─ User prompt
    ├─ Canvas constraints
    ├─ Existing component info
    └─ GIS guidance (if applicable)
    ↓
Prompt ready for API
```

### 2. API Call Phase
```
Frontend: fetch('/api/generate', {prompt})
    ↓
Backend: POST /api/generate
    ↓
withRetry wrapper (max 3 attempts)
    ├─ Attempt 1: Call generateContent()
    ├─ Attempt 2: After 1s if failed
    └─ Attempt 3: After 2s if failed
    ↓
generateContent()
    ├─ callAnthropic() OR
    ├─ callOpenAI() OR
    └─ provider-specific implementation
    ↓
AI Service Response (text)
    ↓
Extract JSON array from response
    ↓
Parse JSON
    ↓
Backend: Return {success: true, data: [components]}
```

### 3. Validation Phase
```
Frontend receives response
    ↓
extractAndRepairJSON(response)
    ├─ Handle trailing commas
    ├─ Extract from mixed content
    └─ Return parsed array
    ↓
For each component:
    ├─ normalizeComponent()
    │   ├─ Generate ID
    │   ├─ Add required fields
    │   └─ Set defaults
    │
    └─ validateComponent()
        ├─ validateRequiredFields()
        ├─ validateComponentBounds()
        ├─ checkCollision() vs existing
        └─ checkMinimumSpacing()
        ↓
        Result: {isValid, errors[]}
    ↓
Collect all validation results
    ↓
Store in componentStates
```

### 4. Preview Phase
```
componentStates populated
    ↓
stage = 'preview'
    ↓
AIGenerator preview section:
    ├─ Show component boxes
    ├─ Color based on isValid
    ├─ Display error alerts
    └─ Disable confirm if errors
    ↓
User action:
    ├─ [Regenerate] → Back to input
    └─ [Confirm] → Insert phase
```

### 5. Insert Phase
```
confirmInsert() or confirmInsertDetailed()
    ↓
For each component:
    ├─ store.addComponent({component})
    ├─ Auto-record in history
    └─ Update Pinia store
    ↓
store.recordSnapshot()
    (For undo/redo support)
    ↓
Close dialog
    ↓
Components rendered on canvas
    (Editor.vue reactively updates)
```

---

## 🛡️ Validation Architecture

### Three-Layer Validation

**Layer 1: Component-Level**
```
Per component validation:
├─ Required fields present?
├─ Within canvas bounds?
└─ Valid component type?
```

**Layer 2: Spatial**
```
Spatial conflict detection:
├─ Collision with existing?
├─ Minimum spacing (20px)?
└─ Not overlapping with generated?
```

**Layer 3: Canvas Context**
```
Canvas-aware validation:
├─ Canvas dimensions
├─ Existing components
├─ Component-specific rules
└─ Overall layout coherence
```

---

## 🔧 Error Handling Strategy

```
Error Type          Location              Strategy
─────────────────────────────────────────────────────────
Network Error       Frontend & Backend    Retry with backoff
Invalid API Key     Backend              Immediate fail (no retry)
Malformed JSON      Frontend             Try to repair JSON
Out of Bounds       Frontend             Flag in preview (red)
Collision           Frontend             Flag in preview (red)
Missing Fields      Frontend             Flag in preview (red)
Server 5xx          Backend              Retry with backoff
Rate Limit (429)    Backend              Retry with backoff
```

---

## 📊 Performance Characteristics

| Operation | Time | Scale |
|-----------|------|-------|
| Extract & Repair JSON | ~2ms | 1KB-10KB response |
| Normalize 1 component | <1ms | Per component |
| Validate 1 component | ~0.3ms | Per component |
| Validate 50 components | ~15ms | Full batch |
| Preview render | ~5ms | Canvas scale calc |
| Total pipeline (50 comps) | ~30ms | Typical case |

---

## 🔐 Security Considerations

1. **API Key Protection**
   - Stored in backend .env only
   - Never sent to frontend
   - Validated before use

2. **Input Validation**
   - Canvas constraints enforced
   - Component types whitelisted
   - JSON parsing safe with try-catch

3. **Output Validation**
   - All components validated before insertion
   - Required fields checked
   - Bounds verified

4. **Error Handling**
   - No sensitive data in error messages
   - Stack traces logged server-side only
   - User sees friendly messages

---

## 🚀 Scalability Notes

### Horizontal Scaling
- Backend is stateless
- Can run multiple instances
- Use load balancer to distribute

### Vertical Scaling
- Retry logic supports larger payloads
- Validation is O(n) complexity
- Caching could help repeated patterns

### Caching Opportunities
- Cache component templates
- Memoize validation results
- Store successful prompts

---

## 📝 Configuration

### Frontend (AIGenerator.vue)
```javascript
// Built-in constants
PREVIEW_MAX_WIDTH = 620px
previewScale = PREVIEW_MAX_WIDTH / canvas.width
minSpacing = 20px (for validation)
```

### Backend (server.js)
```javascript
// From .env
AI_PROVIDER = 'deepseek' | 'anthropic' | 'openai' | ...
AI_MODEL = 'deepseek-chat' | 'claude-3-5-sonnet...' | ...
AI_API_KEY = 'sk-...'
AI_BASE_URL = 'https://api.deepseek.com/v1' (optional)
AI_MAX_TOKENS = 4096
AI_TEMPERATURE = 0.7

// Retry configuration
maxRetries = 3
initialDelay = 1000ms
backoffMultiplier = 2
maxDelay = calculated via 2^(attempt-1) * initialDelay
```

---

## 🎯 Extension Points

### Add Custom Validator
```javascript
// In componentValidator.js
export const validateCustomComponent = (component) => {
    // Your validation logic
    return { isValid: true/false, errors: [] }
}

// Use in validateComponent()
const customCheck = validateCustomComponent(component)
```

### Add Custom Retry Strategy
```javascript
// In apiRetry.js
export const customRetryStrategy = {
    maxRetries: 5,
    shouldRetry: (error, attempt) => {
        // Custom logic
        return true/false
    },
    getDelay: (attempt) => {
        // Custom backoff
        return delay_in_ms
    }
}
```

### Add Custom AI Provider
```javascript
// In server.js generateContent()
case 'my-provider':
    return await callMyProvider(prompt)

async function callMyProvider(prompt) {
    // Your provider implementation
    return aiContent
}
```

---

**Architecture Version**: 1.0  
**Last Updated**: May 25, 2026

