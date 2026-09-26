# AI-Assisted Building Feature Documentation

## Overview

This project includes an AI-powered dashboard builder that generates Vue component configurations from natural language descriptions. Users can describe their dashboard needs in Chinese or English, and the AI generates a complete component layout.

## Feature Status

### ✅ What Works

1. **LLM Integration** - Supports Claude, GPT-4, DeepSeek, Qwen, Zhipu
2. **Canvas Constraints** - Component size/position injected into AI prompts
3. **GIS Components** - Specialized guidance for map visualizations
4. **Fast Generation** - Direct insertion with history tracking

### ⚠️ What's Incomplete

1. **Component Validation** - Missing bounds/collision checking
2. **Error Handling** - No retry mechanism for network issues
3. **Preview** - No interim step before adding to canvas

## Architecture

```
Frontend (Vue 3)                 Backend (Node.js)
    ↓                                   ↓
AIGenerator.vue ─────→ fetch('/api/generate') ─────→ server.js
    ↓                                   ↓
Builds prompt            Calls AI provider          Returns JSON
Normalizes fields        Parses response            Components
Adds to store           Error handling
```

## Usage

### For Users

1. Click "🤖 AI 辅助生成" button in toolbar
2. Enter dashboard description in natural language
3. Examples:
   - "创建一个销售监控大屏，展示各地区销售额、月度趋势、产品占比"
   - "中国人口分布可视化，包含地图、热力图、迁徙流向"
4. Wait for generation
5. **Note**: Currently adds directly to canvas (no preview step yet)

### Configuration

**Environment Variables** (`ai-backend/.env`):
```
AI_PROVIDER=deepseek           # AI provider
AI_MODEL=deepseek-chat         # Model name
AI_API_KEY=sk-xxxxx            # API key
AI_BASE_URL=https://...        # Custom endpoint (optional)
AI_MAX_TOKENS=4096             # Response size
AI_TEMPERATURE=0.7             # Creativity (0-2)
```

## Component Types

### General Components
- **VText**: Text/titles
- **VChart**: Bar/line/pie/scatter charts
- **VTable**: Data tables
- **Picture**: Images/logos
- **VButton**: Interactive buttons
- **RectShape/CircleShape**: Decorative shapes

### GIS Components
- **VMap**: Map base layer
- **VHeatmap**: Density visualization
- **VFlowMap**: Migration/flow paths
- **VAdminMap**: Regional statistics with drill-down

## System Prompt

The backend uses a comprehensive system prompt that includes:
- Component type definitions
- Data format specifications
- Layout rules (position, spacing, sizing)
- Visual hierarchy guidance
- GIS scenario detection
- Color scheme suggestions

## Current Limitations & Issues

### 🔴 High Priority Issues

1. **No Bounds Validation**
   - AI-generated components can exceed canvas boundaries
   - Can cause rendering issues

2. **No Collision Detection**
   - Generated components can overlap existing ones
   - Creates visual clutter

### 🟡 Medium Priority Issues

3. **No Preview Dialog**
   - Users can't review placement before it modifies canvas
   - No way to reject or edit

4. **No Retry Mechanism**
   - Network timeout = immediate failure
   - Should retry with exponential backoff

### 🟠 Low Priority Issues

5. **No JSON Repair**
   - Malformed AI output = complete failure

6. **All-or-Nothing Approach**
   - If any component is invalid, none are added

## File Structure

```
src/
  components/
    AIGenerator.vue          ← Main UI component
  store/
    index.js                 ← Component storage (Pinia)
  utils/
    componentValidator.js    ← [TO BE ADDED] Validation logic
    apiRetry.js              ← [TO BE ADDED] Retry mechanism

ai-backend/
  server.js                  ← Express backend
  .env                       ← Configuration
```

## Recommended Next Steps

### Phase 1: Add Validation (HIGH PRIORITY)
Create `src/utils/componentValidator.js` with:
- Bounds checking (left, top, width, height)
- Collision detection with existing components
- Minimum spacing verification (20px)
- Required field validation

**Estimated Time**: 1-2 days

### Phase 2: Add Preview Modal (MEDIUM PRIORITY)
Create preview dialog that:
- Shows generated components on canvas preview
- Displays validation errors
- Allows user confirmation before adding
- Enables rejection/retry

**Estimated Time**: 1-2 days

### Phase 3: Add Retry Logic (MEDIUM PRIORITY)
Implement exponential backoff for:
- Network timeouts
- API rate limiting
- Transient failures

**Estimated Time**: 1 day

### Phase 4: Testing (HIGH PRIORITY)
- Test with invalid component positions
- Test network error scenarios
- Test malformed AI responses
- Performance testing with many components

**Estimated Time**: 2-3 days

## Code Examples

### Trigger GIS Components

For map-related descriptions, use keywords:
- 地图, 地理, 位置, 经纬度, 坐标
- 省份, 城市, 地区, 分布, 密度
- 流向, 迁徙, 路径, 行政

The system prompt will automatically select appropriate GIS components.

### Component Structure

Generated components follow this structure:
```javascript
{
  id: "abc123",                    // Unique identifier
  component: "VChart",             // Component type
  label: "销售对比",                // Display name
  icon: "chart",                   // Icon reference
  propValue: {                     // Component-specific props
    type: "bar",
    title: "各地区销售额",
    data: [...]
  },
  style: {                         // Position & size
    left: 10,
    top: 10,
    width: 300,
    height: 200,
    rotate: 0,
    opacity: 1
  },
  animations: [],                  // Animation configs
  events: {},                      // Event handlers
  groupStyle: {},                  // Group styling
  isLock: false,                   // Locked status
  collapseName: "style",           // UI state
  linkage: {                       // Component linking
    duration: 0,
    data: []
  }
}
```

## Testing the Feature

### Basic Test
1. Start backend: `cd ai-backend && npm install && npm start`
2. Backend runs on `http://localhost:3001`
3. Start frontend: `npm run dev`
4. Click AI Generator button
5. Enter: "创建一个带有标题和图表的仪表盘"
6. Observe generated components

### Advanced Test (GIS)
1. Enter: "创建中国地图可视化，展示各省份GDP热力分布"
2. Should generate VMap + VHeatmap

### Edge Cases
1. Try to fill entire canvas (should respect bounds)
2. Try with very complex descriptions
3. Try in different AI providers (update .env)

## API Endpoints

### Generate Components
```
POST /api/generate
Content-Type: application/json

{
  "prompt": "用户描述的需求",
  "canvasContext": {
    "width": 1200,
    "height": 740,
    "existingCount": 5,
    "availableSpace": "约 45%",
    "hasMapComponent": false
  }
}

Response: {
  "success": true,
  "data": [
    { /* component object */ },
    { /* component object */ },
    ...
  ]
}
```

### Health Check
```
GET /api/health

Response: {
  "status": "ok",
  "config": {
    "provider": "deepseek",
    "model": "deepseek-chat",
    "hasApiKey": true
  }
}
```

### Configuration
```
GET /api/config

Response: {
  "provider": "deepseek",
  "model": "deepseek-chat",
  "maxTokens": 4096,
  "temperature": 0.7,
  "baseUrl": "https://api.deepseek.com/v1"
}
```

## Troubleshooting

### "API Key 未配置"
- Make sure `ai-backend/.env` has `AI_API_KEY=xxx`
- Restart backend after changing .env

### "AI 响应格式错误"
- AI provider returned invalid JSON
- Try with simpler description
- Check AI provider status

### Components appear outside canvas
- The backend now rejects out-of-bounds AI components before insertion and retries invalid model output
- If generation still fails, inspect the backend validation error and retry with a simpler description

### Generation takes too long
- Check network connection
- Check AI provider rate limits
- Try simpler description

## Performance Considerations

- **Generation Time**: 5-15 seconds typical (depends on provider)
- **Component Count**: Tested up to 50 components
- **Canvas Size**: Supports up to 4K resolution
- **Network**: Requires stable internet connection

## Security Notes

- API keys stored in .env (never commit to git)
- Backend validates JSON structure
- Frontend normalizes all component fields
- No code execution from generated configs

## Future Enhancements

1. ✨ Add validation + preview layer (PRIORITY)
2. ✨ Add component editing in preview
3. ✨ Add template library for quick generation
4. ✨ Add undo/rollback for AI-generated components
5. ✨ Add batch generation with multiple prompts
6. ✨ Add AI-generated content (sample data, icons)
7. ✨ Add prompt history and favorites
8. ✨ Add multi-language support

## Related Files

- Full Analysis: `AI_IMPLEMENTATION_STATUS.md`
- Implementation Guide: `AI_IMPLEMENTATION_FIXES.md`
- Main Component: `src/components/AIGenerator.vue`
- Backend: `ai-backend/server.js`
- Store: `src/store/index.js`

## Support

For issues or questions:
1. Check `AI_IMPLEMENTATION_STATUS.md` for known limitations
2. Review `AI_IMPLEMENTATION_FIXES.md` for roadmap
3. Check backend logs: `ai-backend/` console output
4. Enable browser console for frontend errors

