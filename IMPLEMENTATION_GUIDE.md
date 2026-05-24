# Implementation Details & File Location Guide

## Quick Reference: Where Everything Is

### 1. Type Definitions (TypeScript)
```
src/types/
  ├── canvas.ts         # Canvas & AreaData types
  ├── component.ts      # CanvasComponent, ComponentStyle interfaces
  ├── store.ts          # Store state & action types
  ├── animation.ts      # Animation interface
  ├── event.ts          # Event parameter types
  └── index.ts          # Re-export all types
```

**Key Files to Update for Runtime Validation:**
- Would need to add: `src/validators/` or `src/schemas/` directory
- Consider using `zod` or `ajv` library

---

### 2. 8-Direction Resize Implementation

#### Core Files:
```
src/components/Editor/
  └── Shape.vue                # Resize handles, cursor logic (lines 60-268)

src/utils/
  ├── calculateComponentPositonAndSize.js   # 8 resize functions (lines 1-250)
  ├── translate.js                         # Matrix math helpers
  └── style.js                             # Coordinate transforms
```

#### Key Functions:
| Function | File | Purpose |
|----------|------|---------|
| `calculateLeftTop()` | calculateComponentPositonAndSize.js:20 | LT corner resize |
| `calculateRightTop()` | calculateComponentPositonAndSize.js:58 | RT corner resize |
| `calculateRightBottom()` | calculateComponentPositonAndSize.js:96 | RB corner resize |
| `calculateLeftBottom()` | calculateComponentPositonAndSize.js:134 | LB corner resize |
| `calculateTop()` | calculateComponentPositonAndSize.js:172 | Top edge resize |
| `calculateRight()` | calculateComponentPositonAndSize.js:189 | Right edge resize |
| `calculateBottom()` | calculateComponentPositonAndSize.js:206 | Bottom edge resize |
| `calculateLeft()` | calculateComponentPositonAndSize.js:223 | Left edge resize |
| `calculateRotatedPointCoordinate()` | translate.js | Matrix rotation math |
| `getCenterPoint()` | translate.js | Get component center |

#### Event Flow:
```
User drags resize handle
  ↓
Shape.vue: handleMouseDownOnPoint() (line 303)
  ↓
calculateComponentPositonAndSize(point, style, curPositon, ...)
  ↓
One of 8 functions called based on point name
  ↓
store.setShapeStyle(style) updates component
  ↓
ResizeCommand recorded for undo/redo
```

---

### 3. Bidirectional Sync Implementation

#### Primary Files:
```
src/custom-component/
  ├── common/CommonAttr.vue        # Universal style editor (lines 1-138)
  ├── Picture/Attr.vue             # Picture-specific properties
  ├── VText/Attr.vue               # Text-specific properties
  ├── VTable/Attr.vue              # Table-specific properties
  └── [others]/Attr.vue            # Component-specific panels

src/components/
  └── CanvasAttr.vue               # Canvas-level properties

src/store/
  └── index.js                     # State management (lines 128-146)
```

#### Data Binding Pattern:
```vue
<!-- Template: Direct v-model to store property -->
<el-input v-model.number="curComponent.style[key]" type="number" />

<!-- Script: Computed reference to reactive store data -->
<script setup>
const curComponent = computed(() => store.curComponent)
</script>
```

#### History Recording Pattern:
```javascript
// In attribute panel (CommonAttr.vue):
@mousedown="setInitial(curComponent.style)"
@mouseup="handleStyleChange"

// handleStyleChange detects changes and creates command:
const command = new StyleCommand({
  componentId: curComponent.value.id,
  prevStyle,
  newStyle,
})
store.recordSnapshot(command)
```

#### Event Flow:
```
Canvas Change:
  Shape.vue drag → store.setShapeStyle() → curComponent.style updated
                → CommonAttr.vue inputs reflect change (v-model)

Panel Change:
  Input change → v-model updates curComponent.style
              → @mouseup="handleStyleChange" fires
              → StyleCommand created & recorded
              → Canvas reflects change (reactive)
```

---

### 4. Layer Management (Z-Index)

#### Files:
```
src/components/
  ├── Editor/ContextMenu.vue           # Right-click layer ops (lines 94-140)
  └── RealTimeComponentList.vue        # Layer panel UI (lines 1-125)

src/store/
  └── index.js                         # Layer operations (lines 614-664)
                                       # - upComponent() 
                                       # - downComponent()
                                       # - topComponent()
                                       # - bottomComponent()

src/utils/history/commands/
  └── LayerCommand.js                  # Layer undo/redo (lines 1-54)
```

#### Key State:
```javascript
// src/store/index.js (line 41)
const componentData = ref([])  // Array index = z-index
// componentData[0] = bottom layer (z-index: 0)
// componentData[n-1] = top layer (z-index: n-1)
```

#### Array Index to Z-Index Mapping:
```javascript
// Example: 3 components
const componentData = ref([A, B, C])

// Visual z-order:
// C is topmost (index 2, last in array)
// B is middle (index 1)
// A is bottom (index 0, first in array)

// DOM renders in order: A first (behind), C last (on top)
```

#### Layer Operation Examples:
```javascript
// Move B up (from index 1 to index 2)
const upComponent = () => {
  swap(draft, 1, 2)  // [A, C, B]
  curComponentIndex.value = 2
}

// Move B to top (already there in this case)
const topComponent = () => {
  draft.splice(1, 1)  // Remove B
  draft.push(B)       // Add B to end
}

// Move to bottom
const bottomComponent = () => {
  draft.splice(idx, 1)  // Remove component
  draft.unshift(comp)   // Add to start
}
```

#### Visual Layer Panel Display:
```vue
<!-- RealTimeComponentList.vue reverses display order -->
<!-- So top layer appears first in list, bottom appears last -->
const transformIndex = (index) => {
  return componentData.value.length - 1 - index  // Reverse index
}
```

---

### 5. Snap/Alignment Implementation

#### Main File:
```
src/components/Editor/
  └── MarkLine.vue                # All snap logic (lines 1-269)
```

#### Snap Detection Algorithm:

**Step 1: Get component styles** (lines 57-65)
```javascript
const curComponentStyle = getComponentRotatedStyle(curComponent.value.style)
const componentStyle = getComponentRotatedStyle(component.style)
```

**Step 2: Build snap conditions** (lines 69-146)
```javascript
const conditions = {
  top: [
    {
      isNearly: isNearly(curComponentStyle.top, top),
      line: 'xt',
      dragShift: top,      // Where to move dragged component
      lineShift: top,      // Where to draw guide line
    },
    // ... 4 more conditions for horizontal
  ],
  left: [
    // ... 5 conditions for vertical
  ]
}
```

**Step 3: Check conditions** (lines 150-164)
```javascript
Object.keys(conditions).forEach(key => {
  conditions[key].forEach((condition) => {
    if (!condition.isNearly) return      // Not close enough
    
    // Apply snap
    store.setShapeSingleStyle({
      key,
      value: condition.dragShift
    })
    
    // Show guide line
    condition.lineNode.style[key] = `${condition.lineShift}px`
  })
})
```

**Step 4: Smart line selection** (lines 183-223)
```javascript
const chooseTheTureLine = (needToShow, isDownward, isRightward) => {
  // Show only best line per direction to avoid clutter
  if (isRightward) {
    if (needToShow.includes('yr')) lineStatus.yr = true
    else if (needToShow.includes('yc')) lineStatus.yc = true
    else if (needToShow.includes('yl')) lineStatus.yl = true
  }
  // ... similar for other directions
}
```

#### Snap Detection Conditions (per component):
```javascript
// For each other component, check 5 vertical conditions:
top: [
  curEdge == otherEdge,       // Align top edges
  curEdge == otherBottom,     // Cur top = other bottom (adjacent)
  curCenter == otherCenter,   // Align centers
  curBottom == otherEdge,     // Cur bottom = other top
  curBottom == otherBottom,   // Align bottom edges
]

left: [
  curLeft == otherLeft,       // Align left edges
  curRight == otherLeft,      // Adjacent (right to left)
  curCenter == otherCenter,   // Align centers
  curLeft == otherRight,      // Adjacent (left to right)
  curRight == otherRight,     // Align right edges
]
```

#### Snap Tolerance:
```javascript
// src/components/Editor/MarkLine.vue (line 26)
const diff = 3  // 3 pixel tolerance

// Line 225-227
const isNearly = (dragValue, targetValue) => {
  return Math.abs(dragValue - targetValue) <= diff
}
```

#### Performance:
```javascript
// Throttle to 60fps (line 230-245)
const THROTTLE_INTERVAL = 16  // milliseconds

eventBus.on('move', (isDownward, isRightward) => {
  const now = performance.now()
  if (now - lastShowTime >= THROTTLE_INTERVAL) {
    lastShowTime = now
    showLine(isDownward, isRightward)
  }
})
```

#### Event Integration:
```javascript
// Shape.vue emits move event (lines 119-123)
eventBus.emit('move',
  e.clientY - dragState.startY > 0,   // isDownward
  e.clientX - dragState.startX > 0    // isRightward
)
```

---

## Architecture Patterns Used

### 1. Command Pattern (Undo/Redo)
```
src/utils/history/
  ├── BaseCommand.js              # Abstract command class
  ├── commands/
  │   ├── MoveCommand.js          # Position changes
  │   ├── ResizeCommand.js        # Size changes
  │   ├── RotateCommand.js        # Rotation changes
  │   ├── StyleCommand.js         # Style changes
  │   ├── LayerCommand.js         # Z-index changes
  │   └── ... (10+ other commands)
  └── index.js                    # Export all commands
```

### 2. Reactive State Management (Pinia)
```
src/store/
  └── index.js                    # useMainStore()
      • Reactive refs for state
      • Computed properties
      • Action methods
      • History management
```

### 3. Component Pattern (Vue 3 Composition API)
```
src/components/Editor/
  └── index.vue                   # Main canvas
      ├── Shape.vue               # Individual component wrapper
      ├── MarkLine.vue            # Snap guides
      ├── ContextMenu.vue         # Right-click menu
      └── Area.vue                # Multi-select rectangle

src/custom-component/
  └── [ComponentType]/
      ├── Component.vue           # Render component
      └── Attr.vue                # Property panel
```

### 4. Utility Functions (Pure Functions)
```
src/utils/
  ├── calculateComponentPositonAndSize.js  # Resize math
  ├── translate.js                        # Coordinate transforms
  ├── style.js                            # Style helpers
  └── ... (15+ other utilities)
```

---

## Enhancement Opportunities

### 1. Add Runtime Validation
```javascript
// NEW: src/validators/componentValidator.ts
import { z } from 'zod'

const ComponentStyleSchema = z.object({
  left: z.number().optional(),
  top: z.number().optional(),
  width: z.number().positive(),
  height: z.number().positive(),
  rotate: z.number().optional(),
  // ... more properties
})

const CanvasComponentSchema = z.object({
  id: z.string(),
  component: z.string(),
  style: ComponentStyleSchema,
  // ... more properties
})

export const validateComponent = (data: unknown) => {
  return CanvasComponentSchema.parse(data)
}
```

### 2. Add Layer Visibility
```vue
<!-- ENHANCE: src/components/RealTimeComponentList.vue -->
<div class="icon-container">
  <span 
    class="iconfont icon-eye" 
    :class="{ hidden: item.isHidden }"
    @click="toggleVisibility(index)"
  ></span>
  <!-- ... existing icons -->
</div>
```

### 3. Add Custom Snap Distance
```javascript
// ENHANCE: src/store/index.js
const snapDistance = ref(3)  // Make configurable

// Use in MarkLine.vue
const isNearly = (dragValue, targetValue) => {
  return Math.abs(dragValue - targetValue) <= store.snapDistance
}
```

### 4. Add Z-Index Display
```vue
<!-- ENHANCE: src/components/RealTimeComponentList.vue -->
<span class="z-index">{{ componentData.length - transformIndex(index) }}</span>
```

---

## Testing Checklist

- [ ] Resize all 8 directions on unrotated component
- [ ] Resize rotated component (45°, 90°, etc.)
- [ ] Resize group with rotated children
- [ ] Edit width in panel, verify canvas updates
- [ ] Drag component, verify panel updates
- [ ] Snap to other component edges
- [ ] Snap to centers
- [ ] Multi-component snap behavior
- [ ] Undo/redo all operations
- [ ] Layer reorder and verify z-order
- [ ] Rotate cursor with component rotation

