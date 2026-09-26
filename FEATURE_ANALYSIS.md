# Visual Drag-and-Drop Low-Code Project: Core Features Analysis

**Analysis Date:** May 24, 2026  
**Project:** visual-drag-demo (Vue 3 + Vite + Pinia)  
**Search Depth:** Very thorough (entire codebase scan + all related utilities)

---

## 1. Runtime Component Validation

### Status: ⚠️ **PARTIALLY IMPLEMENTED (CUSTOM RUNTIME PROTOCOL, NOT STANDARD JSON SCHEMA)**

### Findings:

- **No Standard JSON Schema Files Found**: The project still has no `.json` schema contract (except `iconfont.json` for icons)
- **No AJV/json-schema Dependency**: Validation is implemented through project-owned runtime modules rather than a standard JSON Schema library
- **Custom Runtime Validation Exists**: `src/schemas/component.schema.js` validates component protocol data, while `src/utils/aiComponentValidation.js` adds required-field, bounds, overlap, and spacing checks for AI output
- **Type Definitions via TypeScript**: The project uses **TypeScript interface-based type definitions** (not JSON Schema):
  - `src/types/canvas.ts` — Canvas structure types
  - `src/types/component.ts` — Component data types  
  - `src/types/store.ts` — Store state types
  - `src/types/animation.ts` — Animation types
  - `src/types/event.ts` — Event types

### Type Definition Examples:
```typescript
// src/types/component.ts
export interface ComponentStyle {
  left?: number
  top?: number
  width: number
  height: number
  rotate?: number
  opacity?: number
  fontSize?: number
  // ... more properties
}

export interface CanvasComponent {
  id: string
  component: string
  label: string
  icon: string
  propValue?: PropValue
  style: ComponentStyle
  animations: Animation[]
  events: Record<string, EventParam>
  groupStyle: Record<string, any>
  isLock: boolean
  collapseName?: string
  linkage?: LinkageConfig
  request?: RequestConfig
  lastScale?: number
}
```

### Runtime Validation:
- **AI output is checked at runtime** before it enters the canvas flow
- **Scope**: unknown types, malformed component data, required fields, bounds, overlaps, and minimum spacing
- **Remaining gap**: this is not yet a formal JSON Schema contract and live-provider/browser regression evidence is still pending

### Future Standardization Option:
```javascript
// If a formal interchange contract becomes necessary, consider:
// - ajv (JSON Schema)
// - zod (TypeScript-native)
// - io-ts (runtime type checking)
```

---

## 2. 8-Direction Resize

### Status: ✅ **FULLY IMPLEMENTED with MATRIX TRANSFORMS**

### Implementation Details:

#### Resize Handles (Shape.vue):
```javascript
// src/components/Editor/Shape.vue (lines 60-85)
const pointList = ['lt', 't', 'rt', 'r', 'rb', 'b', 'lb', 'l']  // 8 directions
const pointList2 = ['r', 'l']  // Special: line-shape only supports left/right

// Mapping to initial angles for rotation-aware cursor
const initialAngle = {
  lt: 0,    // left-top
  t: 45,    // top
  rt: 90,   // right-top
  r: 135,   // right
  rb: 180,  // right-bottom
  b: 225,   // bottom
  lb: 270,  // left-bottom
  l: 315,   // left
}
```

#### Rotation-Aware Resizing:
The `calculateComponentPositonAndSize.js` utility implements **8 specialized functions** that handle rotation:

```javascript
// src/utils/calculateComponentPositonAndSize.js
const funcs = {
  lt: calculateLeftTop,
  t: calculateTop,
  rt: calculateRightTop,
  r: calculateRight,
  rb: calculateRightBottom,
  b: calculateBottom,
  lb: calculateLeftBottom,
  l: calculateLeft,
}

// Each function uses matrix transformations:
// 1. Rotates coordinates to axis-aligned space: calculateRotatedPointCoordinate(..., -style.rotate)
// 2. Calculates new width/height in unrotated space
// 3. Enforces aspect ratio if needed (needLockProportion)
// 4. Rotates back: calculateRotatedPointCoordinate(..., style.rotate)
```

#### Example: Left-Top Corner Resize
```javascript
function calculateLeftTop(style, curPositon, proportion, needLockProportion, pointInfo) {
  const { symmetricPoint } = pointInfo
  // 1. Find center point of the move
  let newCenterPoint = getCenterPoint(curPositon)
  
  // 2. Rotate to unrotated coordinate space (remove rotation)
  let newTopLeftPoint = calculateRotatedPointCoordinate(curPositon, newCenterPoint, -style.rotate)
  let newBottomRightPoint = calculateRotatedPointCoordinate(symmetricPoint, newCenterPoint, -style.rotate)
  
  // 3. Calculate new dimensions in unrotated space
  let newWidth = newBottomRightPoint.x - newTopLeftPoint.x
  let newHeight = newBottomRightPoint.y - newTopLeftPoint.y
  
  // 4. Lock proportion if needed (for groups with rotated children)
  if (needLockProportion) {
    if (newWidth / newHeight > proportion) {
      newTopLeftPoint.x += Math.abs(newWidth - newHeight * proportion)
      newWidth = newHeight * proportion
    } else {
      newTopLeftPoint.y += Math.abs(newHeight - newWidth / proportion)
      newHeight = newWidth / proportion
    }
    
    // 5. Rotate coordinates back and recalculate
    const rotatedTopLeftPoint = calculateRotatedPointCoordinate(newTopLeftPoint, newCenterPoint, style.rotate)
    newCenterPoint = getCenterPoint(rotatedTopLeftPoint)
    // ... recalculate with updated center
  }
  
  // 6. Apply new style
  if (newWidth > 0 && newHeight > 0) {
    style.width = Math.round(newWidth)
    style.height = Math.round(newHeight)
    style.left = Math.round(newTopLeftPoint.x)
    style.top = Math.round(newTopLeftPoint.y)
  }
}
```

#### Cursor Management:
```javascript
// src/components/Editor/Shape.vue (lines 72-81)
const angleToCursor = [
  { start: 338, end: 23, cursor: 'nw' },   // 0°-23° & 338°-360° → NW
  { start: 23, end: 68, cursor: 'n' },     // N
  { start: 68, end: 113, cursor: 'ne' },   // NE
  { start: 113, end: 158, cursor: 'e' },   // E
  { start: 158, end: 203, cursor: 'se' },  // SE
  { start: 203, end: 248, cursor: 's' },   // S
  { start: 248, end: 293, cursor: 'sw' },  // SW
  { start: 293, end: 338, cursor: 'w' },   // W
]

// Dynamically updates cursor based on component's current rotation
const getCursor = () => {
  const rotate = mod360(curComponent.value.style.rotate)
  // Maps each handle to the correct cursor based on rotation
}
```

#### Aspect Ratio Locking:
```javascript
// src/components/Editor/Shape.vue (lines 391-401)
const isNeedLockProportion = () => {
  if (props.element.component != 'Group') return false
  
  // Groups with rotated children lock aspect ratio during resize
  const ratates = [0, 90, 180, 360]
  for (const component of props.element.propValue) {
    if (!ratates.includes(mod360(parseInt(component.style.rotate)))) {
      return true  // Non-axis-aligned children → lock proportion
    }
  }
  return false
}
```

### Performance Optimization:
```javascript
// RequestAnimationFrame batching for smooth dragging
if (!rafId) {
  rafId = requestAnimationFrame(() => {
    rafId = null
    store.setShapeStyle(style)  // Update once per frame
  })
}
```

### Key Utility Functions:
- `calculateRotatedPointCoordinate(point, center, angle)` — Rotate point around center
- `getCenterPoint(style)` — Calculate component center
- `mod360(angle)` — Normalize angle to 0-360°

---

## 3. Property Panel Bidirectional Sync

### Status: ✅ **BIDIRECTIONAL SYNC IMPLEMENTED**

### Architecture:

#### Flow Diagram:
```
Canvas (Direct Manipulation)
         ↓↑ (reactive binding)
    Store (Pinia)
         ↓↑ (v-model & computed)
 Property Panel (Attr.vue)
```

### Implementation Details:

#### Canvas → Panel (Automatic):
```vue
<!-- src/custom-component/common/CommonAttr.vue -->
<el-form-item v-for="({ key, label }, index) in styleKeys" :key="index" :label="label">
  <!-- Direct v-model binding to component's style -->
  <el-color-picker v-if="isIncludesColor(key)" v-model="curComponent.style[key]" show-alpha></el-color-picker>
  <el-input 
    v-else
    v-model.number="curComponent.style[key]"
    type="number"
  />
</el-form-item>
```

**How it works:**
```javascript
// src/custom-component/common/CommonAttr.vue (lines 45-57)
const curComponent = computed(() => store.curComponent)  // Reactive reference

// When canvas updates curComponent, the panel automatically updates
// because it's a reactive computed property
```

#### Panel → Canvas (Event-Based):
```javascript
// src/custom-component/common/CommonAttr.vue (lines 66-96)
let initialStyle = null

const setInitial = (style) => {
  initialStyle = JSON.parse(JSON.stringify(style))  // Save snapshot
}

const handleStyleChange = () => {
  if (!curComponent.value || !initialStyle) return
  
  const currentStyle = curComponent.value.style
  const changedKeys = []
  const prevStyle = {}
  const newStyle = {}
  
  // Detect which properties changed
  Object.keys(currentStyle).forEach(key => {
    if (initialStyle[key] !== currentStyle[key]) {
      changedKeys.push(key)
      prevStyle[key] = initialStyle[key]
      newStyle[key] = currentStyle[key]
    }
  })
  
  // Record undo/redo with history
  if (changedKeys.length > 0) {
    const command = new StyleCommand({
      componentId: curComponent.value.id,
      prevStyle,
      newStyle,
    })
    store.recordSnapshot(command)
  }
  
  initialStyle = JSON.parse(JSON.stringify(currentStyle))
}

// Template binding triggers change detection
@mousedown="setInitial(curComponent.style)"
@mouseup="handleStyleChange"
```

#### Direct Canvas Manipulation → Panel (Reactive):
```javascript
// src/store/index.js (lines 133-146)
const setShapeStyle = ({ top, left, width, height, rotate, padding }) => {
  if (!curComponent.value) return
  if (top !== undefined) curComponent.value.style.top = Math.round(top)
  if (left !== undefined) curComponent.value.style.left = Math.round(left)
  if (width) curComponent.value.style.width = Math.round(width)
  if (height) curComponent.value.style.height = Math.round(height)
  if (rotate) curComponent.value.style.rotate = Math.round(rotate)
}
```

**Sync Flow:**
1. User drags resize handle on canvas
2. `Shape.vue` calls `store.setShapeStyle(style)`
3. Store updates `curComponent.value.style` directly
4. Because `CommonAttr.vue` has `v-model="curComponent.style[key]"`, inputs update automatically
5. User can then click in panel to record snapshot with `StyleCommand`

### Bidirectional Examples:

#### Example 1: Resize on Canvas
```
1. Drag right-edge handle
2. setShapeStyle({width: 400}) called
3. curComponent.style.width = 400
4. CommonAttr.vue inputs auto-update
5. StyleCommand records undo/redo
```

#### Example 2: Edit Width in Panel
```
1. User types "500" in width input
2. v-model="curComponent.style[width]" updates store
3. @mouseup="handleStyleChange" fires
4. StyleCommand recorded with {prevWidth: 400, newWidth: 500}
5. If on canvas, component updates reactively
```

#### Example 3: Picture Component Flip
```vue
<!-- src/custom-component/Picture/Attr.vue -->
<el-checkbox v-model="curComponent.propValue.flip.horizontal" label="horizontal">
  水平翻转
</el-checkbox>
```
- Two-way binding updates both component state and rendering instantly

### Data Flow with History:
```javascript
// src/store/index.js (lines 182-196)
const recordSnapshot = (recipeOrCommand, description = '状态变更') => {
  if (isCommand(recipeOrCommand)) {
    executeCommand(recipeOrCommand)
  } else {
    const recipe = recipeOrCommand || (draft => {})
    const [nextState, patches, inversePatches] = produceWithPatches(componentData.value, recipe)
    componentData.value = nextState
    
    const command = new SnapshotCommand({
      patches,
      inversePatches,
      description
    })
    executeCommand(command)
  }
}

// StyleCommand example
const command = new StyleCommand({
  componentId: curComponent.value.id,
  prevStyle: {width: 400},
  newStyle: {width: 500},
})
store.recordSnapshot(command)
```

### Caveats/Limitations:
1. **Style properties only**: Direct sync works for style properties (top, left, width, height, etc.)
2. **propValue properties**: Custom component properties require manual snapshot (`Picture` flip example)
3. **No automatic undo from panel edits**: Changes in panel require explicit `handleStyleChange` call or manual `recordSnapshot`

---

## 4. Layer Management with Z-Index Mapping

### Status: ⚠️ **PARTIALLY IMPLEMENTED** (Index-Based, No Visual Z-Index Display)

### Current Implementation:

#### Layer Order Storage:
```typescript
// src/types/canvas.ts (lines 15-23)
export interface AreaData {
  style: {
    top: number
    left: number
    width: number
    height: number
  }
  components: CanvasComponent[]
}

// src/store/index.js (lines 41)
const componentData = ref([])  // Array index = z-index (later index = higher z-order)
```

**Key Principle:** Components are stored in **array order**, where:
- Index `0` = bottom layer
- Index `length - 1` = top layer
- Array is rendered in order in DOM

#### Layer Control Panel:
```vue
<!-- src/components/RealTimeComponentList.vue -->
<template>
  <div class="real-time-component-list">
    <div
      v-for="(item, index) in componentData"
      :key="index"
      class="list"
      :class="{ actived: transformIndex(index) === curComponentIndex }"
      @click="onClick(transformIndex(index))"
    >
      <span class="iconfont" :class="'icon-' + getComponent(index).icon"></span>
      <span>{{ getComponent(index).label }}</span>
      <div class="icon-container">
        <span class="iconfont icon-shangyi" @click="upComponent(transformIndex(index))"></span>
        <span class="iconfont icon-xiayi" @click="downComponent(transformIndex(index))"></span>
        <span class="iconfont icon-shanchu" @click="deleteComponent(transformIndex(index))"></span>
      </div>
    </div>
  </div>
</template>

<script setup>
// Display order is reversed (top layer first in visual list)
const getComponent = (index) => {
  return componentData.value[componentData.value.length - 1 - index]
}

const transformIndex = (index) => {
  return componentData.value.length - 1 - index
}
```

#### Layer Operations:
```javascript
// src/store/index.js (lines 614-664)

const upComponent = () => {  // Move forward in array (higher z-index)
  if (curComponentIndex.value < componentData.value.length - 1) {
    const idx = curComponentIndex.value
    recordSnapshot(draft => {
      swap(draft, idx, idx + 1)  // Swap positions
    }, '上移图层')
    curComponentIndex.value = idx + 1
  } else {
    toast('已经到顶了')
  }
}

const downComponent = () => {  // Move backward in array (lower z-index)
  if (curComponentIndex.value > 0) {
    const idx = curComponentIndex.value
    recordSnapshot(draft => {
      swap(draft, idx, idx - 1)  // Swap positions
    }, '下移图层')
    curComponentIndex.value = idx - 1
  } else {
    toast('已经到底了')
  }
}

const topComponent = () => {  // Move to end of array (topmost)
  if (curComponentIndex.value < componentData.value.length - 1) {
    const idx = curComponentIndex.value
    const comp = curComponent.value
    recordSnapshot(draft => {
      draft.splice(idx, 1)
      draft.push(comp)  // Push to end
    }, '置顶图层')
    curComponentIndex.value = componentData.value.length - 1
  } else {
    toast('已经到顶了')
  }
}

const bottomComponent = () => {  // Move to start of array (bottommost)
  if (curComponentIndex.value > 0) {
    const idx = curComponentIndex.value
    const comp = curComponent.value
    recordSnapshot(draft => {
      draft.splice(idx, 1)
      draft.unshift(comp)  // Unshift to start
    }, '置底图层')
    curComponentIndex.value = 0
  } else {
    toast('已经到底了')
  }
}
```

#### Layer Command (History-Based):
```javascript
// src/utils/history/commands/LayerCommand.js
class LayerCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.type = 'layer'
    this.componentId = options.componentId   // Which component moved
    this.action = options.action             // 'up' | 'down' | 'top' | 'bottom'
    this.prevIndex = options.prevIndex       // Previous position
    this.newIndex = options.newIndex         // New position
  }

  async execute() {
    const store = await this._getStore()
    store.setComponentIndex(this.componentId, this.newIndex)  // Move component
  }

  async undo() {
    const store = await this._getStore()
    store.setComponentIndex(this.componentId, this.prevIndex)  // Undo move
  }
}
```

#### Right-Click Context Menu Operations:
```vue
<!-- src/components/Editor/ContextMenu.vue (lines 94-140) -->
<ul @mouseup="handleMouseUp">
  <li v-if="!curComponent.isLock" @click="topComponent">置顶</li>
  <li v-if="!curComponent.isLock" @click="bottomComponent">置底</li>
  <li v-if="!curComponent.isLock" @click="upComponent">上移</li>
  <li v-if="!curComponent.isLock" @click="downComponent">下移</li>
</ul>
```

#### DOM Rendering (Z-Index via Array Order):
```vue
<!-- src/components/Editor/index.vue (lines 16-59) -->
<Shape
  v-for="(item, index) in componentData"
  :key="item.id"
  :default-style="item.style"
  :style="getShapeStyle(item.style)"
  :active="item.id === (curComponent || {})?.id"
  :element="item"
  :index="index"
>
  <component :is="item.component" ... />
</Shape>

<!-- Later items in array render on top due to DOM order -->
```

#### CSS Z-Index Declarations:
```scss
// src/components/Editor/Shape.vue (lines 435-450)
.shape {
  position: absolute;
  &.dragging {
    z-index: 1000;  // During drag, bring to front
  }
}
```

### Limitations:

1. **❌ No Visual Z-Index Display**: The layer panel doesn't show numeric z-index values
2. **❌ No Layer Grouping**: Layers can't be organized into groups or folders
3. **❌ No Layer Naming**: Default naming from component labels only
4. **❌ No Layer Lock Per-Layer**: Lock state only on component, not separately in layer panel
5. **❌ No Layer Visibility Toggle**: No eye icon to hide layers during editing

### Layer State Mapping:
```
Array Index    DOM Order    Visual Priority
    0           First           Lowest (bottom)
    1           Second
   ...           ...
  n-1           Last            Highest (top)
```

### Example Flow:
```javascript
// Initial state: [A, B, C] where C is topmost
componentData.value = [A, B, C]  // A at index 0, C at index 2

// User: "Move B up"
upComponent()  // curComponentIndex = 1
// Result: [A, C, B]  // B now at index 2 (moved forward)

// User: "Move B to top" (already at top, can't go higher)
topComponent()  // Already at length-1
// toast: '已经到顶了'
```

---

## 5. Snap/Alignment (吸附对齐)

### Status: ✅ **WELL-IMPLEMENTED** (Multiple Snap Modes)

### Architecture:

#### Snap Line Component:
```vue
<!-- src/components/Editor/MarkLine.vue (lines 1-50) -->
<template>
  <div class="mark-line">
    <div
      v-for="line in lines"
      v-show="lineStatus[line] || false"
      :key="line"
      :ref="setItemRef"
      class="line"
      :class="line.includes('x')? 'xline' : 'yline'"
    ></div>
  </div>
</template>

<!-- Lines represent 6 guide positions -->
<!-- Horizontal: xt (top), xc (center), xb (bottom) -->
<!-- Vertical: yl (left), yc (center), yr (right) -->
```

#### Snap Configuration:
```javascript
// src/components/Editor/MarkLine.vue (lines 24-33)
const lines = ['xt', 'xc', 'xb', 'yl', 'yc', 'yr']  // 6 guide lines
const diff = 3  // Snap within 3 pixels
const lineStatus = reactive({
  xt: false,
  xc: false,
  xb: false,
  yl: false,
  yc: false,
  yr: false,
})
```

### Snap Detection Logic:

#### Horizontal Alignment (Y-axis):
```javascript
// src/components/Editor/MarkLine.vue (lines 69-107)
const conditions = {
  top: [
    {
      // Is dragged component's top edge aligned with other's top edge?
      isNearly: isNearly(curComponentStyle.top, top),
      line: 'xt',
      dragShift: top,  // Move dragged component here
      lineShift: top,  // Draw line here
    },
    {
      // Is dragged component's bottom edge aligned with other's top edge?
      isNearly: isNearly(curComponentStyle.bottom, top),
      line: 'xt',
      dragShift: top - curComponentStyle.height,
      lineShift: top,
    },
    {
      // Is center aligned?
      isNearly: isNearly(curComponentStyle.top + curComponentHalfHeight, top + componentHalfHeight),
      line: 'xc',  // Center line
      dragShift: top + componentHalfHeight - curComponentHalfHeight,
      lineShift: top + componentHalfHeight,
    },
    // ... more conditions for other components
  ],
  // Similar logic for left (vertical alignment)
}
```

#### Vertical Alignment (X-axis):
```javascript
// src/components/Editor/MarkLine.vue (lines 108-146)
left: [
  {
    // Left edge to left edge
    isNearly: isNearly(curComponentStyle.left, left),
    line: 'yl',
    dragShift: left,
    lineShift: left,
  },
  {
    // Right edge to left edge (adjacent)
    isNearly: isNearly(curComponentStyle.right, left),
    line: 'yl',
    dragShift: left - curComponentStyle.width,
    lineShift: left,
  },
  {
    // Center to center
    isNearly: isNearly(curComponentStyle.left + curComponentHalfwidth, left + componentHalfwidth),
    line: 'yc',
    dragShift: left + componentHalfwidth - curComponentHalfwidth,
    lineShift: left + componentHalfwidth,
  },
  // ... more conditions
]
```

#### Snap Tolerance:
```javascript
// src/components/Editor/MarkLine.vue (lines 225-227)
const isNearly = (dragValue, targetValue) => {
  return Math.abs(dragValue - targetValue) <= diff  // 3 pixel tolerance
}
```

### Snap Modes Supported:

| Mode | Description | Implementation |
|------|-------------|-----------------|
| **Edge-to-Edge** | Top/bottom/left/right edges align | `conditions.top/left[0,1,3,4]` |
| **Center-to-Center** | Centers align | `conditions.top/left[2]` + `conditions.top/left[2]` |
| **Mixed** | Edges align with centers or other edges | All 5 conditions per axis |
| **Rotation-Aware** | Handles rotated components | `getComponentRotatedStyle()` |

### Snap Display Algorithm:

#### Multiple Snaps (Choose Best):
```javascript
// src/components/Editor/MarkLine.vue (lines 168-223)
const needToShow = []

Object.keys(conditions).forEach(key => {
  conditions[key].forEach((condition) => {
    if (!condition.isNearly) return
    if (!condition.lineNode) return
    
    // Update component position
    store.setShapeSingleStyle({
      key,  // 'top' or 'left'
      value: rotate != 0 ? translatecurComponentShift(key, condition, curComponentStyle) : condition.dragShift,
    })
    
    // Position guide line
    condition.lineNode.style[key] = `${condition.lineShift}px`
    needToShow.push(condition.line)
  })
})

// Choose single best line per direction
// (Multiple lines at once looks ugly, so show only most relevant)
if (needToShow.length) {
  chooseTheTureLine(needToShow, isDownward, isRightward)
}
```

#### Smart Line Selection (Direction-Based):
```javascript
// src/components/Editor/MarkLine.vue (lines 183-223)
const chooseTheTureLine = (needToShow, isDownward, isRightward) => {
  // For vertical lines: prioritize based on drag direction
  if (isRightward) {
    if (needToShow.includes('yr')) {
      lineStatus.yr = true  // Show right edge
    } else if (needToShow.includes('yc')) {
      lineStatus.yc = true  // Show center
    } else if (needToShow.includes('yl')) {
      lineStatus.yl = true  // Show left edge
    }
  } else {
    // Dragging left: show left-to-right priority
    if (needToShow.includes('yl')) lineStatus.yl = true
    else if (needToShow.includes('yc')) lineStatus.yc = true
    else if (needToShow.includes('yr')) lineStatus.yr = true
  }
  
  // Same logic for horizontal (top/center/bottom)
  if (isDownward) {
    if (needToShow.includes('xb')) lineStatus.xb = true
    else if (needToShow.includes('xc')) lineStatus.xc = true
    else if (needToShow.includes('xt')) lineStatus.xt = true
  } else {
    if (needToShow.includes('xt')) lineStatus.xt = true
    else if (needToShow.includes('xc')) lineStatus.xc = true
    else if (needToShow.includes('xb')) lineStatus.xb = true
  }
}
```

### Rotation-Aware Snap:
```javascript
// src/components/Editor/MarkLine.vue (lines 57-65)
const curComponentStyle = getComponentRotatedStyle(curComponent.value.style)
const componentStyle = getComponentRotatedStyle(component.style)

// getComponentRotatedStyle calculates bounding box of rotated component
// This ensures snapping works correctly for rotated elements
```

### Performance Optimization:

#### Throttling:
```javascript
// src/components/Editor/MarkLine.vue (lines 229-245)
let lastShowTime = 0
const THROTTLE_INTERVAL = 16  // ~60fps

onMounted(() => {
  eventBus.on('move', (isDownward, isRightward) => {
    const now = performance.now()
    if (now - lastShowTime >= THROTTLE_INTERVAL) {
      lastShowTime = now
      showLine(isDownward, isRightward)  // Only run every 16ms
    }
  })

  eventBus.on('unmove', () => {
    hideLine()
    lastShowTime = 0
  })
})
```

#### Event Emission from Shape:
```javascript
// src/components/Editor/Shape.vue (lines 110-124)
const onDragMove = (e, newPos, timestamp, dragState) => {
  // ... position component ...
  
  nextTick(() => {
    eventBus.emit('move',
      e.clientY - dragState.startY > 0,  // isDownward
      e.clientX - dragState.startX > 0   // isRightward
    )
  })
}
```

### Snap CSS:
```scss
// src/components/Editor/MarkLine.vue (lines 248-268)
.mark-line {
  height: 100%;
}

.line {
  background: #59c7f9;  // Light blue
  position: absolute;
  z-index: 1000;
}

.xline {
  width: 100%;    // Horizontal line spans full width
  height: 1px;
}

.yline {
  width: 1px;     // Vertical line spans full height
  height: 100%;
}
```

### What's NOT Supported:

1. **❌ Distribution Spacing**: No automatic equal spacing between multiple components
2. **❌ Snap to Grid**: Only snap to other components, not grid points
3. **❌ Snap Distance Configuration**: Hardcoded to 3 pixels
4. **❌ Smart Guides**: No dimension indicators or measurement labels
5. **❌ Snap to Canvas**: No snap to canvas edges
6. **❌ Multi-Component Snap**: Snap distance applies per pair, not groups

### Alignment Features Present:

| Feature | Status | Location |
|---------|--------|----------|
| Edge-to-Edge Snap | ✅ | MarkLine.vue:70-107 |
| Center Snap | ✅ | MarkLine.vue:87, 125 |
| Mixed Snap | ✅ | All conditions combined |
| Rotation Support | ✅ | getComponentRotatedStyle() |
| Visual Guide Lines | ✅ | 6-line system (xt,xc,xb,yl,yc,yr) |
| Smart Line Selection | ✅ | chooseTheTureLine() |
| Performance Throttling | ✅ | 16ms throttle |

---

## Summary Table

| Feature | Status | Implementation | Quality |
|---------|--------|-----------------|---------|
| **Runtime component validation** | ⚠️ Partial | Custom schema + AI semantic validator; not standard JSON Schema | Good baseline |
| **8-Dir Resize** | ✅ Full | 8 functions + matrix math | Excellent |
| **Bidirectional Sync** | ✅ Full | v-model + commands | Very Good |
| **Layer Management** | ⚠️ Partial | Array-based, no UI labels | Good (basic) |
| **Snap/Alignment** | ✅ Full | 6 lines, multi-mode | Very Good |

---

## Recommendations for Enhancement

### Priority 1 (High Impact):
1. **Consider a formal JSON Schema contract** → Use `zod` or `ajv` only if cross-service schema compatibility becomes necessary
2. **Add Layer Visibility Toggle** → Eye icons in layer panel
3. **Add Custom Snap Distance** → User-configurable snap tolerance
4. **Add Snap-to-Grid** → Optional grid-based snapping

### Priority 2 (Medium):
1. **Layer Grouping/Folders** → Organize layers hierarchically
2. **Distribution Spacing** → Auto-space components evenly
3. **Z-Index Numeric Display** → Show actual z-values in layer panel
4. **Smart Guides with Measurements** → Show distance indicators

### Priority 3 (Nice-to-Have):
1. **Layer Effects/Opacity Control** → Per-layer opacity in panel
2. **Layer Lock Per-Layer** → Separate from component lock
3. **Layer Search/Filter** → Find layers by name
4. **Multiple Canvas Support** → Snap to multiple scenes

