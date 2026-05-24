# Context Menu Implementation Analysis - Visual Drag-and-Drop Editor

## Overview
The context menu system uses a Command Pattern architecture with Pinia store integration. The implementation spans across multiple layers: Vue components, store actions, and utility functions.

---

## 1. ARCHITECTURE DIAGRAM

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER INTERACTIONS                            │
├──────────────────┬──────────────────┬──────────────────────────┤
│ Right-Click Menu │ Keyboard Shortcut│ Store Method Calls       │
└────────┬─────────┴────────┬─────────┴──────────────┬───────────┘
         │                  │                        │
    ContextMenu.vue    shortcutKey.js            Store Actions
         │                  │                        │
    ┌────▼────────────┬─────▼─────────┬─────────────▼────┐
    │ Menu shows at   │ Global keydown │ copy/paste/cut   │
    │ right-click pos │ handler        │ delete/lock/etc  │
    │                 │                │                  │
    │ Displays options│ Checks if Ctrl+│ Record history   │
    │ Copy/Paste/Cut  │ Cmd held       │ Create Commands  │
    │ Delete/Lock etc │                │                  │
    └────┬────────────┴─────┬──────────┴──────────┬───────┘
         │                  │                     │
         └──────────────────┼─────────────────────┘
                            │
                    ┌───────▼──────────┐
                    │   Store/Index.js │
                    │                  │
                    │ copyData, isCut  │
                    │ recordSnapshot   │
                    │ undo/redo stack  │
                    └───────┬──────────┘
                            │
                    ┌───────▼──────────┐
                    │ History Commands │
                    │                  │
                    │ DeleteCommand    │
                    │ AddCommand       │
                    │ LayerCommand     │
                    │ SnapshotCommand  │
                    └───────┬──────────┘
                            │
                    ┌───────▼──────────────────────┐
                    │   Store Methods Execute      │
                    │                              │
                    │ deleteComponentById()        │
                    │ addComponentAtIndex()        │
                    │ setComponentIndex() etc      │
                    └──────────────────────────────┘
```

---

## 2. CONTEXT MENU COMPONENT (ContextMenu.vue)

### Location: `src/components/Editor/ContextMenu.vue`

### Key Features:

**Template Structure:**
```vue
<div class="contextmenu" :style="{ top: menuTop, left: menuLeft }">
  <ul>
    <!-- For selected unlocked component -->
    <li @click="copy">复制 (Copy)</li>
    <li @click="paste">粘贴 (Paste)</li>
    <li @click="cut">剪切 (Cut)</li>
    <li @click="deleteComponent">删除 (Delete)</li>
    <li @click="lock">锁定 (Lock)</li>
    <li @click="topComponent">置顶 (To Front)</li>
    <li @click="bottomComponent">置底 (To Back)</li>
    <li @click="upComponent">上移 (Move Up)</li>
    <li @click="downComponent">下移 (Move Down)</li>
    
    <!-- For locked component -->
    <li @click="unlock">解锁 (Unlock)</li>
    
    <!-- For canvas (no component) -->
    <li @click="paste">粘贴 (Paste)</li>
  </ul>
</div>
```

### State Management:
```javascript
const copyData = ref(null)  // Local ref to track copy state

// Accessed from store:
const { menuTop, menuLeft, menuShow, curComponent, curComponentIndex, componentData } 
  = storeToRefs(store)
```

### Methods:

#### 1. Copy Operation
```javascript
const copy = () => {
    store.copy()  // Calls store method
}
```
**Flow:** `copy()` → `store.copy()` → Sets `copyData` in store

#### 2. Paste Operation
```javascript
const paste = () => {
    const copyDataValue = store.copyData
    if (!copyDataValue) return
    
    const data = deepCopyHelper(copyDataValue.data)
    data.style.top = menuTop.value      // Position at menu location
    data.style.left = menuLeft.value    // Position at menu location
    
    const command = new AddCommand({
        component: data,
        index: undefined,
    })
    store.recordSnapshot(command)  // Record for undo/redo
}
```
**Key Point:** Paste uses menu coordinates, not keyboard offset

#### 3. Delete Operation
```javascript
const deleteComponent = () => {
    if (!curComponent.value) return
    
    const command = new DeleteCommand({
        componentId: curComponent.value.id,
        component: curComponent.value,
        index: curComponentIndex.value,
    })
    store.recordSnapshot(command)
}
```

#### 4. Cut Operation
```javascript
const cut = () => {
    store.cut()  // Calls store method
}
```

#### 5. Layer Operations
```javascript
const upComponent = () => {
    if (!curComponent.value || curComponentIndex.value >= componentData.value.length - 1) return
    
    const command = new LayerCommand({
        componentId: curComponent.value.id,
        action: 'up',
        prevIndex: curComponentIndex.value,
        newIndex: curComponentIndex.value + 1,
    })
    store.recordSnapshot(command)
}
```

**Similar methods:** `downComponent()`, `topComponent()`, `bottomComponent()`

### Helper Function:
```javascript
const deepCopyHelper = (data) => {
    const result = deepCopy(data)
    result.id = generateID()  // NEW ID for pasted component
    if (result.component === 'Group') {
        // Recursively handle groups
        result.propValue.forEach((component, i) => {
            result.propValue[i] = deepCopyHelper(component)
        })
    }
    return result
}
```

---

## 3. KEYBOARD SHORTCUT HANDLER (shortcutKey.js)

### Location: `src/utils/shortcutKey.js`

### Key Code Mappings:
```javascript
const ctrlKey = 17         // Ctrl or Cmd
const commandKey = 91      // Mac Command key

// Operations
const vKey = 86   // V - Paste
const cKey = 67   // C - Copy
const xKey = 88   // X - Cut
const yKey = 89   // Y - Redo
const zKey = 90   // Z - Undo
const dKey = 68   // D - Delete
const deleteKey = 46  // Delete key
const lKey = 76   // L - Lock
const uKey = 85   // U - Unlock
```

### Shortcut Maps:

#### Base Map (Always Available)
```javascript
const basemap = {
    [vKey]: paste,      // Ctrl+V
    [yKey]: redo,       // Ctrl+Y
    [zKey]: undo,       // Ctrl+Z
    [sKey]: save,       // Ctrl+S
    [pKey]: preview,    // Ctrl+P
    [eKey]: clearCanvas // Ctrl+E
}
```

#### Locked Component Map
```javascript
const lockMap = {
    ...basemap,
    [uKey]: unlock,  // Ctrl+U to unlock
}
```

#### Unlocked Component Map
```javascript
const unlockMap = {
    ...basemap,
    [cKey]: copy,          // Ctrl+C
    [xKey]: cut,           // Ctrl+X
    [gKey]: compose,       // Ctrl+G
    [bKey]: decompose,     // Ctrl+B
    [dKey]: deleteComponent,    // Ctrl+D
    [deleteKey]: deleteComponent // Delete key
    [lKey]: lock,          // Ctrl+L
}
```

### Global Listener:
```javascript
export function listenGlobalKeyDown() {
    const store = useMainStore()

    window.onkeydown = (e) => {
        if (!store.isInEdiotr) return  // Only active in editor
        
        const { curComponent } = store
        const { keyCode } = e

        // Track Ctrl/Cmd key state
        if (keyCode === ctrlKey || keyCode === commandKey) {
            isCtrlOrCommandDown = true
        } 
        // Direct Delete key (no modifier)
        else if (keyCode == deleteKey && curComponent) {
            const command = new DeleteCommand({...})
            store.recordSnapshot(command)
        } 
        // Modifier key + other key
        else if (isCtrlOrCommandDown) {
            if (unlockMap[keyCode] && (!curComponent || !curComponent.isLock)) {
                e.preventDefault()
                unlockMap[keyCode]()
            } else if (lockMap[keyCode] && curComponent && curComponent.isLock) {
                e.preventDefault()
                lockMap[keyCode]()
            }
        }
    }

    window.onkeyup = (e) => {
        if (e.keyCode === ctrlKey || e.keyCode === commandKey) {
            isCtrlOrCommandDown = false
        }
    }
}
```

### Paste Function Details:
```javascript
function paste() {
    const store = useMainStore()
    const copyDataValue = store.copyData
    if (!copyDataValue) return
    
    const data = deepCopy(copyDataValue.data)
    data.id = generateID()
    
    // Handle group components
    if (data.component === 'Group') {
        data.propValue.forEach((component, i) => {
            data.propValue[i] = deepCopy(data.propValue[i])
            data.propValue[i].id = generateID()
        })
    }
    
    // Offset position by 10px (keyboard paste)
    data.style.top += 10
    data.style.left += 10
    
    const command = new AddCommand({
        component: data,
        index: undefined,
    })
    store.recordSnapshot(command)
}
```

**Key Difference from Context Menu:** 
- Keyboard paste: offsets by 10px
- Context menu paste: uses exact menu coordinates

---

## 4. STORE ACTIONS (store/index.js)

### Location: `src/store/index.js`

### Copy/Paste/Cut State:
```javascript
const copyData = ref(null)   // Stores: { data, index }
const isCut = ref(false)     // Tracks if operation was cut
```

### Copy Action:
```javascript
const copy = () => {
    if (!curComponent.value) {
        toast('请选择组件')
        return
    }
    restorePreCutData()  // Restore any previous cut component
    copyData.value = {
        data: deepCopy(curComponent.value),
        index: curComponentIndex.value,
    }
    isCut.value = false
}
```

### Paste Action:
```javascript
const paste = (isMouse) => {
    if (!copyData.value) {
        toast('请选择组件')
        return
    }

    const data = deepCopy(copyData.value.data)
    data.id = generateID()

    if (isMouse) {
        // Context menu paste - use exact coordinates
        data.style.top = menuTop.value
        data.style.left = menuLeft.value
    } else {
        // Keyboard paste - offset by 10px
        data.style.top += 10
        data.style.left += 10
    }

    // Handle group components
    if (data.component === 'Group') {
        data.propValue.forEach((component, i) => {
            data.propValue[i] = deepCopyHelper(component)
        })
    }

    recordSnapshot(draft => {
        draft.push(data)
    }, '粘贴组件')

    if (isCut.value) {
        copyData.value = null  // Clear clipboard after cut+paste
    }
}
```

### Cut Action:
```javascript
const cut = () => {
    if (!curComponent.value) {
        toast('请选择组件')
        return
    }
    restorePreCutData()
    copyData.value = {
        data: deepCopy(curComponent.value),
        index: curComponentIndex.value,
    }
    deleteComponent()  // Delete original
    isCut.value = true
}
```

### Delete Component:
```javascript
const deleteComponent = (index) => {
    if (index === undefined) {
        index = curComponentIndex.value
    }

    if (index == curComponentIndex.value) {
        curComponentIndex.value = null
        curComponent.value = null
    }

    if (/\d/.test(index)) {
        recordSnapshot(draft => {
            draft.splice(index, 1)
        }, '删除组件')
    }
}
```

### Delete by ID:
```javascript
const deleteComponentById = (componentId) => {
    const index = componentData.value.findIndex(c => c.id === componentId)
    if (index !== -1) {
        recordSnapshot(draft => {
            const idx = draft.findIndex(c => c.id === componentId)
            if (idx !== -1) {
                draft.splice(idx, 1)
            }
        }, '删除组件')
        if (curComponent.value && curComponent.value.id === componentId) {
            curComponent.value = null
            curComponentIndex.value = null
        }
    }
}
```

### Lock/Unlock:
```javascript
const lock = () => {
    if (!curComponent.value) return
    recordSnapshot(draft => {
        const component = draft.find(c => c.id === curComponent.value.id)
        if (component) {
            component.isLock = true
        }
    }, '锁定组件')
}

const unlock = () => {
    if (!curComponent.value) return
    recordSnapshot(draft => {
        const component = draft.find(c => c.id === curComponent.value.id)
        if (component) {
            component.isLock = false
        }
    }, '解锁组件')
}
```

---

## 5. HOW CONTEXT MENU IS TRIGGERED

### Flow in Editor Component (`src/components/Editor/index.vue`):

```javascript
// Step 1: Listen for right-click on editor
<div 
    id="editor"
    @contextmenu="handleContextMenu"
>

// Step 2: Handle context menu event
const handleContextMenu = (e) => {
    e.stopPropagation()
    e.preventDefault()

    let target = e.target
    let top = e.offsetY
    let left = e.offsetX
    
    // Calculate position relative to editor
    while (target instanceof SVGElement) {
        target = target.parentNode
    }

    while (!target.className.includes('editor')) {
        left += target.offsetLeft
        top += target.offsetTop
        target = target.parentNode
    }

    // Step 3: Show menu at calculated position
    store.showContextMenu({ top, left })
}

// Step 4: Store method updates menu state
const showContextMenu = ({ top, left }) => {
    menuShow.value = true
    menuTop.value = top
    menuLeft.value = left
}
```

### Context Menu Display:
```vue
<div 
    v-show="menuShow" 
    class="contextmenu" 
    :style="{ top: menuTop + 'px', left: menuLeft + 'px' }"
>
```

---

## 6. HISTORY COMMAND SYSTEM

### Delete Command Flow:
```javascript
// ContextMenu.vue - deleteComponent()
const command = new DeleteCommand({
    componentId: curComponent.value.id,
    component: curComponent.value,  // Store full copy
    index: curComponentIndex.value,
})
store.recordSnapshot(command)

// DeleteCommand.js - execute()
async execute() {
    const store = await this._getStore()
    store.deleteComponentById(this.componentId)
}

// DeleteCommand.js - undo()
async undo() {
    const store = await this._getStore()
    const componentToRestore = deepCopy(this.component)
    store.addComponentAtIndex({ 
        component: componentToRestore, 
        index: this.index 
    })
}
```

### Add Command Flow:
```javascript
// ContextMenu.vue - paste()
const command = new AddCommand({
    component: data,
    index: undefined,
})
store.recordSnapshot(command)

// AddCommand.js - execute()
async execute() {
    const store = await this._getStore()
    const componentToAdd = deepCopy(this.component)
    
    if (!componentToAdd.id) {
        componentToAdd.id = generateID()
    }
    
    this._addedId = componentToAdd.id
    store.addComponentAtIndex({ 
        component: componentToAdd, 
        index: this.index 
    })
}

// AddCommand.js - undo()
async undo() {
    const store = await this._getStore()
    const idToRemove = this._addedId || this.component.id
    store.deleteComponentById(idToRemove)
}
```

---

## 7. POTENTIAL ISSUES & SOLUTIONS

### Issue 1: Context Menu Delete Not Working for Single Component
**Symptoms:** Delete from context menu doesn't work

**Root Cause:**
- `DeleteCommand` is created with component data
- `store.recordSnapshot()` calls `executeCommand()` which calls `command.execute()`
- But the command might not be properly awaiting async operation

**Check Points:**
1. Verify `deleteComponentById()` is being called
2. Check if `curComponent` is properly set when menu appears
3. Ensure `curComponentIndex` has valid value

### Issue 2: Context Menu Paste Not Working
**Symptoms:** Paste from context menu doesn't work

**Root Cause:**
- Store has `copyData` but context menu paste logic might not match
- Menu coordinates might be wrong
- Component data might not have proper structure

**Check Points:**
1. Verify `store.copyData` is not null
2. Check if menu coordinates are valid
3. Ensure `deepCopyHelper()` generates new IDs
4. Verify position values are numbers

### Issue 3: Keyboard vs Context Menu Inconsistency
**Symptoms:** Paste position differs between keyboard and context menu

**Root Cause:**
- Keyboard paste adds 10px offset
- Context menu paste uses exact coordinates
- This is intentional design

### Issue 4: Component Not Selected When Menu Opens
**Root Cause:**
- Context menu is triggered before component selection
- `curComponent` might be null or previous selection

**Solution:**
- Detect which component is under cursor during right-click
- Set it as current before showing menu options

---

## 8. INTEGRATION POINTS

### ContextMenu ↔ Store
```javascript
// ContextMenu.vue uses store methods
const store = useMainStore()
const { menuTop, menuLeft, menuShow, curComponent, curComponentIndex, componentData } 
    = storeToRefs(store)

// Calls store actions
store.copy()
store.cut()
store.lock()
store.unlock()
store.recordSnapshot(command)
```

### shortcutKey ↔ Store
```javascript
// shortcutKey.js uses store methods
const store = useMainStore()
store.copy()
store.cut()
store.curComponent
store.curComponentIndex
store.recordSnapshot(command)
```

### Store ↔ History Commands
```javascript
// store/index.js
const recordSnapshot = (recipeOrCommand, description) => {
    if (isCommand(recipeOrCommand)) {
        executeCommand(recipeOrCommand)
    } else {
        const [nextState, patches, inversePatches] = produceWithPatches(...)
        const command = new SnapshotCommand({...})
        executeCommand(command)
    }
}
```

---

## 9. DATA FLOW SUMMARY

### Copy Operation:
```
User clicks Copy in ContextMenu
    ↓
ContextMenu.vue: copy() calls store.copy()
    ↓
Store: copy() creates copyData ref with deepCopy(curComponent)
    ↓
Store: isCut = false
    ↓
copyData ready for paste
```

### Paste from Context Menu:
```
User clicks Paste in ContextMenu
    ↓
ContextMenu.vue: paste() reads store.copyData
    ↓
deepCopyHelper() generates new ID for pasted component
    ↓
Position set to menuTop/menuLeft (exact menu coordinates)
    ↓
AddCommand created with pasted data
    ↓
store.recordSnapshot(command) executes command
    ↓
AddCommand.execute() calls store.addComponentAtIndex()
    ↓
Component added to canvas
    ↓
Command pushed to undoStack for undo support
```

### Delete from Context Menu:
```
User clicks Delete in ContextMenu
    ↓
ContextMenu.vue: deleteComponent() checks curComponent exists
    ↓
DeleteCommand created with full component data and index
    ↓
store.recordSnapshot(command) executes command
    ↓
DeleteCommand.execute() calls store.deleteComponentById()
    ↓
Component removed from canvas
    ↓
curComponent/curComponentIndex cleared
    ↓
Command pushed to undoStack for undo support
```

---

## 10. KEY FILES REFERENCE

| File | Purpose | Key Methods |
|------|---------|-----------|
| `src/components/Editor/ContextMenu.vue` | Right-click menu UI | copy, paste, cut, delete, lock, unlock, layer ops |
| `src/utils/shortcutKey.js` | Keyboard shortcuts | listenGlobalKeyDown, paste, copy, cut, delete |
| `src/store/index.js` | State management | copy, paste, cut, delete, lock, unlock, recordSnapshot |
| `src/components/Editor/index.vue` | Editor main component | handleContextMenu, showContextMenu |
| `src/utils/history/commands/DeleteCommand.js` | Delete history | execute, undo |
| `src/utils/history/commands/AddCommand.js` | Add history | execute, undo |
| `src/utils/history/commands/LayerCommand.js` | Layer reorder | execute, undo |

