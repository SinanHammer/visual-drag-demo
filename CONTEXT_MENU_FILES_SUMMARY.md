# Context Menu Implementation - Complete File Reference

## 📂 File Structure Overview

```
src/
├── components/
│   └── Editor/
│       ├── index.vue                    ← Editor main component (triggers context menu)
│       ├── ContextMenu.vue              ← Context menu UI & handlers
│       ├── Shape.vue                    ← Component wrapper
│       └── ...
├── store/
│   └── index.js                         ← Pinia store (state & actions)
├── utils/
│   ├── shortcutKey.js                   ← Keyboard shortcuts handler
│   ├── history/
│   │   ├── index.js                     ← History module exports
│   │   ├── BaseCommand.js               ← Command base class
│   │   ├── HistoryManager.js            ← History management
│   │   ├── SnapshotManager.js           ← Snapshot management
│   │   └── commands/
│   │       ├── index.js                 ← Commands exports
│   │       ├── DeleteCommand.js         ← Delete operation
│   │       ├── AddCommand.js            ← Add/Paste operation
│   │       ├── LayerCommand.js          ← Layer operations (up/down/top/bottom)
│   │       ├── ComposeCommand.js        ← Group combine
│   │       ├── DecomposeCommand.js      ← Group split
│   │       ├── MoveCommand.js           ← Move operation
│   │       ├── ResizeCommand.js         ← Resize operation
│   │       ├── RotateCommand.js         ← Rotate operation
│   │       ├── StyleCommand.js          ← Style changes
│   │       ├── SnapshotCommand.js       ← Immer-based snapshot
│   │       ├── CompositeCommand.js      ← Composite commands
│   │       ├── BatchDeleteCommand.js    ← Batch delete
│   │       └── GroupCommand.js          ← Group operations
│   ├── utils.js                         ← Utility functions (deepCopy, swap, etc.)
│   ├── generateID.js                    ← ID generation
│   ├── eventBus.js                      ← Event bus
│   └── translate.js                     ← Transformation utilities
```

---

## 📝 KEY FILES DETAILED

### 1. **src/components/Editor/index.vue**
**Purpose:** Main editor component, handles right-click context menu trigger

**Key Functions:**
- `handleContextMenu(e)` - Triggered on right-click
  - Calculates menu position
  - Selects component under cursor
  - Shows context menu

**Key Code:**
```javascript
@contextmenu="handleContextMenu"
const handleContextMenu = (e) => {
    e.stopPropagation()
    e.preventDefault()
    
    // Calculate position
    let target = e.target
    let top = e.offsetY
    let left = e.offsetX
    
    while (!target.className.includes('editor')) {
        left += target.offsetLeft
        top += target.offsetTop
        target = target.parentNode
    }
    
    store.showContextMenu({ top, left })
}
```

**Related States:**
- `curComponent` - Currently selected component
- `componentData` - All components on canvas
- `canvasStyleData` - Canvas dimensions

---

### 2. **src/components/Editor/ContextMenu.vue**
**Purpose:** Right-click context menu UI and action handlers

**Key Functions:**
- `copy()` - Copy selected component
- `paste()` - Paste copied component at menu position
- `cut()` - Cut selected component
- `deleteComponent()` - Delete selected component
- `lock()` / `unlock()` - Lock/unlock component
- `upComponent()` / `downComponent()` / `topComponent()` / `bottomComponent()` - Layer operations

**Key Code:**
```vue
<template>
    <div v-show="menuShow" class="contextmenu" :style="{ top: menuTop + 'px', left: menuLeft + 'px' }">
        <ul @mouseup="handleMouseUp">
            <template v-if="curComponent && !curComponent.isLock">
                <li @click="copy">复制</li>
                <li @click="paste">粘贴</li>
                <li @click="cut">剪切</li>
                <li @click="deleteComponent">删除</li>
                <li @click="lock">锁定</li>
                <!-- ... -->
            </template>
        </ul>
    </div>
</template>

<script setup>
const copy = () => {
    store.copy()
}

const paste = () => {
    const copyDataValue = store.copyData
    if (!copyDataValue) return
    
    const data = deepCopyHelper(copyDataValue.data)
    data.style.top = menuTop.value
    data.style.left = menuLeft.value
    
    const command = new AddCommand({ component: data })
    store.recordSnapshot(command)
}

const deleteComponent = () => {
    if (!curComponent.value) return
    
    const command = new DeleteCommand({
        componentId: curComponent.value.id,
        component: curComponent.value,
        index: curComponentIndex.value,
    })
    store.recordSnapshot(command)
}
</script>
```

**Critical States:**
- `menuTop`, `menuLeft` - Menu position
- `menuShow` - Menu visibility
- `curComponent` - Component to operate on
- `copyData` - Copied component data

---

### 3. **src/store/index.js**
**Purpose:** Pinia store with state management and actions

**Key States:**
```javascript
const copyData = ref(null)      // { data, index }
const isCut = ref(false)         // Whether last operation was cut
const curComponent = ref(null)   // Currently selected component
const curComponentIndex = ref(null) // Index in componentData
const componentData = ref([])    // All components
const menuTop = ref(0)           // Context menu Y position
const menuLeft = ref(0)          // Context menu X position
const menuShow = ref(false)      // Menu visibility
const undoStack = ref([])        // Undo history
const redoStack = ref([])        // Redo history
```

**Key Methods:**
```javascript
const copy = () => {
    if (!curComponent.value) return
    restorePreCutData()
    copyData.value = {
        data: deepCopy(curComponent.value),
        index: curComponentIndex.value,
    }
    isCut.value = false
}

const paste = (isMouse) => {
    if (!copyData.value) return
    
    const data = deepCopy(copyData.value.data)
    data.id = generateID()
    
    if (isMouse) {
        data.style.top = menuTop.value
        data.style.left = menuLeft.value
    } else {
        data.style.top += 10
        data.style.left += 10
    }
    
    recordSnapshot(draft => {
        draft.push(data)
    }, '粘贴组件')
}

const cut = () => {
    if (!curComponent.value) return
    restorePreCutData()
    copyData.value = {
        data: deepCopy(curComponent.value),
        index: curComponentIndex.value,
    }
    deleteComponent()
    isCut.value = true
}

const deleteComponent = (index) => {
    if (index === undefined) index = curComponentIndex.value
    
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

const deleteComponentById = (componentId) => {
    const index = componentData.value.findIndex(c => c.id === componentId)
    if (index !== -1) {
        recordSnapshot(draft => {
            const idx = draft.findIndex(c => c.id === componentId)
            if (idx !== -1) draft.splice(idx, 1)
        }, '删除组件')
        if (curComponent.value?.id === componentId) {
            curComponent.value = null
            curComponentIndex.value = null
        }
    }
}

const recordSnapshot = (recipeOrCommand, description) => {
    if (isCommand(recipeOrCommand)) {
        executeCommand(recipeOrCommand)
    } else {
        const [nextState, patches, inversePatches] = produceWithPatches(...)
        const command = new SnapshotCommand({ ... })
        executeCommand(command)
    }
}

const executeCommand = (command) => {
    undoStack.value.push({
        command,
        description: command.description,
        timestamp: Date.now()
    })
    redoStack.value = []
    trimStack()
}

const lock = () => {
    if (!curComponent.value) return
    recordSnapshot(draft => {
        const comp = draft.find(c => c.id === curComponent.value.id)
        if (comp) comp.isLock = true
    }, '锁定组件')
}

const unlock = () => {
    if (!curComponent.value) return
    recordSnapshot(draft => {
        const comp = draft.find(c => c.id === curComponent.value.id)
        if (comp) comp.isLock = false
    }, '解锁组件')
}

const showContextMenu = ({ top, left }) => {
    menuShow.value = true
    menuTop.value = top
    menuLeft.value = left
}

const hideContextMenu = () => {
    menuShow.value = false
}
```

---

### 4. **src/utils/shortcutKey.js**
**Purpose:** Keyboard shortcut handlers

**Key Functions:**
```javascript
export function listenGlobalKeyDown() {
    const store = useMainStore()
    
    window.onkeydown = (e) => {
        if (!store.isInEdiotr) return
        
        const { curComponent } = store
        const { keyCode } = e
        
        if (keyCode === ctrlKey || keyCode === commandKey) {
            isCtrlOrCommandDown = true
        } else if (keyCode == deleteKey && curComponent) {
            const command = new DeleteCommand({...})
            store.recordSnapshot(command)
        } else if (isCtrlOrCommandDown) {
            if (unlockMap[keyCode] && (!curComponent || !curComponent.isLock)) {
                e.preventDefault()
                unlockMap[keyCode]()
            } else if (lockMap[keyCode] && curComponent && curComponent.isLock) {
                e.preventDefault()
                lockMap[keyCode]()
            }
        }
    }
}

function paste() {
    const store = useMainStore()
    const copyDataValue = store.copyData
    if (!copyDataValue) return
    
    const data = deepCopy(copyDataValue.data)
    data.id = generateID()
    
    // Offset by 10px for keyboard paste
    data.style.top += 10
    data.style.left += 10
    
    const command = new AddCommand({ component: data })
    store.recordSnapshot(command)
}

function deleteComponent() {
    const store = useMainStore()
    if (store.curComponent) {
        const command = new DeleteCommand({
            componentId: store.curComponent.id,
            component: store.curComponent,
            index: store.curComponentIndex,
        })
        store.recordSnapshot(command)
    }
}
```

**Key Mappings:**
```javascript
const unlockMap = {
    [cKey]: copy,               // Ctrl+C
    [xKey]: cut,                // Ctrl+X
    [vKey]: paste,              // Ctrl+V
    [dKey]: deleteComponent,    // Ctrl+D
    [deleteKey]: deleteComponent, // Delete
    [lKey]: lock,               // Ctrl+L
    [zKey]: undo,               // Ctrl+Z
    [yKey]: redo,               // Ctrl+Y
}
```

---

### 5. **src/utils/history/commands/DeleteCommand.js**
**Purpose:** Handle delete operation with undo/redo

**Key Methods:**
```javascript
class DeleteCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'delete'
        this.componentId = options.componentId
        this.component = deepCopy(options.component)  // Full copy for restoration
        this.index = options.index
    }

    async execute() {
        const store = await this._getStore()
        store.deleteComponentById(this.componentId)
    }

    async undo() {
        const store = await this._getStore()
        const componentToRestore = deepCopy(this.component)
        store.addComponentAtIndex({ 
            component: componentToRestore, 
            index: this.index 
        })
    }
}
```

---

### 6. **src/utils/history/commands/AddCommand.js**
**Purpose:** Handle add/paste operation with undo/redo

**Key Methods:**
```javascript
class AddCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'add'
        this.component = deepCopy(options.component)
        this.index = options.index
        this._addedId = null
    }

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

    async undo() {
        const store = await this._getStore()
        const idToRemove = this._addedId || this.component.id
        store.deleteComponentById(idToRemove)
    }
}
```

---

### 7. **src/utils/history/commands/LayerCommand.js**
**Purpose:** Handle layer operations (up/down/top/bottom)

**Actions:**
- `up` - Move up one layer
- `down` - Move down one layer
- `top` - Move to top
- `bottom` - Move to bottom

---

## 🔗 Integration Flow

```
User Right-clicks
    ↓
Editor.vue: handleContextMenu()
    ├─ Calculate position
    ├─ Find component under cursor
    └─ store.showContextMenu({ top, left })

ContextMenu.vue Appears
    ├─ Positioned at menuTop/menuLeft
    └─ Shows options based on curComponent.isLock

User Clicks Menu Item
    ├─ copy()     → store.copy()      → copyData set
    ├─ paste()    → AddCommand        → recordSnapshot()
    ├─ cut()      → store.cut()       → deleteComponent()
    ├─ delete()   → DeleteCommand     → recordSnapshot()
    ├─ lock()     → store.lock()      → recordSnapshot()
    └─ layer ops  → LayerCommand      → recordSnapshot()

recordSnapshot()
    ├─ if Command → executeCommand()
    │   ├─ Push to undoStack
    │   └─ Clear redoStack
    └─ if Recipe → produceWithPatches()
        ├─ Generate patches
        └─ Create SnapshotCommand

Command.execute()
    └─ Calls store method:
        ├─ deleteComponentById()
        ├─ addComponentAtIndex()
        ├─ setComponentIndex()
        └─ etc.

Undo/Redo
    ├─ Ctrl+Z → store.undo()
    │   └─ Pop from undoStack → command.undo()
    └─ Ctrl+Y → store.redo()
        └─ Pop from redoStack → command.redo()
```

---

## 🧪 Testing Files References

### Unit Test Patterns:

**For Delete:**
```javascript
// Verify store method called
store.deleteComponentById(id)

// Verify componentData updated
expect(store.componentData.length).toBe(initialLength - 1)

// Verify undo stack has command
expect(store.undoStack.length).toBe(1)

// Verify undo works
await store.undo()
expect(store.componentData.length).toBe(initialLength)
```

**For Paste:**
```javascript
// Verify copyData set after copy
store.copy()
expect(store.copyData).not.toBeNull()

// Verify new component added
const initialLength = store.componentData.length
store.paste()
expect(store.componentData.length).toBe(initialLength + 1)

// Verify new ID generated
const original = store.copyData.data
const pasted = store.componentData[store.componentData.length - 1]
expect(original.id).not.toBe(pasted.id)
```

---

## 📋 Checklist: Files to Review

- [ ] `src/components/Editor/index.vue` - Context menu trigger
- [ ] `src/components/Editor/ContextMenu.vue` - Menu UI and actions
- [ ] `src/store/index.js` - State management
- [ ] `src/utils/shortcutKey.js` - Keyboard shortcuts
- [ ] `src/utils/history/commands/DeleteCommand.js` - Delete logic
- [ ] `src/utils/history/commands/AddCommand.js` - Add/Paste logic
- [ ] `src/utils/history/commands/LayerCommand.js` - Layer operations
- [ ] `src/utils/history/BaseCommand.js` - Command base class
- [ ] `src/utils/generateID.js` - ID generation
- [ ] `src/utils/utils.js` - deepCopy, swap, etc.

---

## 🚀 Quick File Navigation

```bash
# View context menu component
cat src/components/Editor/ContextMenu.vue

# View store
cat src/store/index.js

# View keyboard shortcuts
cat src/utils/shortcutKey.js

# View delete command
cat src/utils/history/commands/DeleteCommand.js

# View add command
cat src/utils/history/commands/AddCommand.js

# View editor component
cat src/components/Editor/index.vue
```

