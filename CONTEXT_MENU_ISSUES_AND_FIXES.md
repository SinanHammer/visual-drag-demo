# Context Menu Issues & Root Cause Analysis

## Problem: Delete and Paste Not Working for Single Components

---

## 🔍 ISSUE #1: Delete Not Working from Context Menu

### Reported Behavior
- User right-clicks on a single component
- Clicks "Delete" from context menu
- Component is NOT deleted from canvas
- May or may not show undo history

### Root Cause Analysis

#### Possible Root Cause #1: Component Selection Issue
**When does this happen?**
- Right-click on canvas area (not on component)
- Right-click on locked component
- Right-click before component is fully rendered

**How to detect:**
```javascript
// ContextMenu.vue - deleteComponent()
const deleteComponent = () => {
    if (!curComponent.value) return  // ← EXITS HERE if no component
    
    const command = new DeleteCommand({
        componentId: curComponent.value.id,
        component: curComponent.value,
        index: curComponentIndex.value,
    })
    store.recordSnapshot(command)
}
```

**Why it fails:**
- `store.showContextMenu()` is called BEFORE component selection updates
- Need to ensure `curComponent` is set when right-click happens

**Fix:**
```javascript
// In Editor.vue handleContextMenu()
const handleContextMenu = (e) => {
    e.stopPropagation()
    e.preventDefault()

    // NEW: Find component under cursor
    let target = e.target
    let componentElement = target.closest('[data-component-id]')
    
    if (componentElement) {
        const componentId = componentElement.dataset.componentId
        const component = store.getComponentById(componentId)
        const index = store.getComponentIndexById(componentId)
        
        if (component) {
            store.setCurComponent({ component, index })
        }
    }

    // ... rest of position calculation ...
    store.showContextMenu({ top, left })
}
```

---

#### Possible Root Cause #2: Async Command Execution Issue
**When does this happen?**
- Delete command is created
- `recordSnapshot()` is called
- But component still appears on screen

**How to detect:**
```javascript
// store/index.js
const executeCommand = (command) => {
    const lastSnapshot = undoStack.value[undoStack.value.length - 1]
    
    if (lastSnapshot && lastSnapshot.command.canMerge(command)) {
        lastSnapshot.command.merge(command)
        lastSnapshot.timestamp = Date.now()
        return
    }
    
    undoStack.value.push({
        command,           // ← Command stored (async execute)
        description: command.description,
        timestamp: Date.now()
    })
    redoStack.value = []
    trimStack()
}
```

**The problem:**
```javascript
// The command.execute() is async but not awaited
// So undoStack gets the command, but execute hasn't finished

executeCommand(command)  // ← Does NOT await execute()

// Command is pushed to undoStack immediately
// But execution happens asynchronously
// If Vue re-renders before execution completes, component still shows
```

**Fix:**
```javascript
// store/index.js - recordSnapshot()
const recordSnapshot = async (recipeOrCommand, description) => {
    if (isCommand(recipeOrCommand)) {
        const command = recipeOrCommand
        
        // IMPORTANT: Execute the command FIRST
        await command.execute()
        
        // THEN record to history
        executeCommand(command)
    } else {
        // ... rest of code ...
    }
}
```

---

#### Possible Root Cause #3: Index vs ID Mismatch
**When does this happen?**
- `curComponentIndex` is null or -1
- Component order changed but index wasn't updated
- Multiple components with same ID somehow

**How to detect:**
```javascript
// ContextMenu.vue - deleteComponent()
const deleteComponent = () => {
    if (!curComponent.value) return
    
    // ADD DEBUG LOGGING
    console.log('Component ID:', curComponent.value.id)
    console.log('Component Index:', curComponentIndex.value)
    console.log('componentData length:', componentData.value.length)
    
    // If index >= length or < 0, it's wrong
    if (curComponentIndex.value < 0 || curComponentIndex.value >= componentData.value.length) {
        console.error('Invalid index!')
        return
    }
    
    // ... create command ...
}
```

**Fix:**
```javascript
// ContextMenu.vue - deleteComponent()
const deleteComponent = () => {
    if (!curComponent.value) return
    
    // Verify index is correct
    const actualIndex = componentData.value.findIndex(
        c => c.id === curComponent.value.id
    )
    
    if (actualIndex === -1) {
        console.error('Component not found in data!')
        return
    }
    
    const command = new DeleteCommand({
        componentId: curComponent.value.id,
        component: deepCopy(curComponent.value),  // Full deep copy
        index: actualIndex,  // Use actual index
    })
    store.recordSnapshot(command)
}
```

---

#### Possible Root Cause #4: DeleteCommand Not Implementing redo()
**When does this happen?**
- Delete works fine
- Undo works fine
- But redo after undo doesn't work

**Check the command:**
```javascript
// src/utils/history/commands/DeleteCommand.js
class DeleteCommand extends BaseCommand {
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

    // MISSING: redo() method!
    // Default redo in BaseCommand just calls execute()
}
```

**Fix:** If BaseCommand has redo(), it should work. Check BaseCommand:

```javascript
// src/utils/history/BaseCommand.js
class BaseCommand {
    async redo() {
        return this.execute()  // ← Should exist
    }
}
```

---

## 🔍 ISSUE #2: Paste Not Working from Context Menu

### Reported Behavior
- User copies a component
- Right-clicks and selects "Paste"
- Nothing happens, or component appears in wrong place
- May paste off-screen or not at all

### Root Cause Analysis

#### Possible Root Cause #1: copyData Not Set
**When does this happen?**
- Click "Paste" without copying first
- Copy failed silently
- Store got reset

**How to detect:**
```javascript
// ContextMenu.vue - paste()
const paste = () => {
    const copyDataValue = store.copyData
    console.log('copyData exists?', !!copyDataValue)
    
    if (!copyDataValue) {
        console.error('No copy data! Cannot paste.')
        return  // ← EXITS HERE
    }
    
    // ... rest of code ...
}
```

**Why it fails:**
```javascript
// store/index.js - copy()
const copy = () => {
    if (!curComponent.value) {
        toast('请选择组件')
        return  // ← Exits if no selection
    }
    restorePreCutData()
    copyData.value = {
        data: deepCopy(curComponent.value),
        index: curComponentIndex.value,
    }
    isCut.value = false
}

// If copy() never runs, copyData stays null
```

**Fix:**
```javascript
// ContextMenu.vue - copy()
const copy = () => {
    console.log('Copy called, current component:', store.curComponent)
    store.copy()
    console.log('After copy, copyData:', store.copyData)
}

// Add error handling:
const paste = () => {
    const copyDataValue = store.copyData
    if (!copyDataValue) {
        console.error('Cannot paste: No component copied')
        toast('请先复制组件')
        return
    }
    // ... rest of code ...
}
```

---

#### Possible Root Cause #2: Menu Coordinates Invalid
**When does this happen?**
- Paste works but component appears off-screen
- Paste appears at position (0, 0)
- Paste appears at wrong screen position (not relative to canvas)

**How to detect:**
```javascript
// ContextMenu.vue - paste()
const paste = () => {
    const copyDataValue = store.copyData
    if (!copyDataValue) return
    
    const data = deepCopyHelper(copyDataValue.data)
    
    console.log('Menu position:', { 
        top: menuTop.value, 
        left: menuLeft.value 
    })
    console.log('Setting paste position:', {
        top: data.style.top,
        left: data.style.left
    })
    
    data.style.top = menuTop.value      // ← Check these values
    data.style.left = menuLeft.value    // ← Should be numbers!
    
    // ... rest of code ...
}
```

**Why it fails:**
```javascript
// Editor.vue - handleContextMenu()
const handleContextMenu = (e) => {
    e.stopPropagation()
    e.preventDefault()

    let target = e.target
    let top = e.offsetY
    let left = e.offsetX
    
    // ISSUE: These might be NaN if calculation fails
    while (target instanceof SVGElement) {
        target = target.parentNode
    }

    while (!target.className.includes('editor')) {
        left += target.offsetLeft  // ← NaN + number = NaN
        top += target.offsetTop
        target = target.parentNode
        
        if (!target) break  // ← Prevent infinite loop
    }

    // top/left might be NaN or undefined
    store.showContextMenu({ top, left })
}
```

**Fix:**
```javascript
// Editor.vue - handleContextMenu()
const handleContextMenu = (e) => {
    e.stopPropagation()
    e.preventDefault()

    let target = e.target
    let top = e.offsetY
    let left = e.offsetX
    
    // Ensure values are valid numbers
    top = isNaN(top) ? 0 : Number(top)
    left = isNaN(left) ? 0 : Number(left)
    
    while (target instanceof SVGElement) {
        target = target.parentNode
    }

    while (target && !target.className?.includes('editor')) {
        const offsetTop = Number(target.offsetTop) || 0
        const offsetLeft = Number(target.offsetLeft) || 0
        
        top += offsetTop
        left += offsetLeft
        target = target.parentNode
        
        if (!target) break
    }
    
    console.log('Calculated position:', { top, left })
    
    // Ensure final values are valid
    top = isNaN(top) ? 0 : Number(top)
    left = isNaN(left) ? 0 : Number(left)
    
    store.showContextMenu({ top, left })
}
```

---

#### Possible Root Cause #3: deepCopyHelper Not Generating New ID
**When does this happen?**
- Paste works but creates duplicate component with same ID
- Multiple pastes overwrite each other
- Component becomes invisible/selected when pasted

**How to detect:**
```javascript
// ContextMenu.vue - paste()
const deepCopyHelper = (data) => {
    const result = deepCopy(data)
    result.id = generateID()  // ← This MUST happen
    
    console.log('Generated new ID:', result.id)
    
    if (result.component === 'Group') {
        result.propValue.forEach((component, i) => {
            result.propValue[i] = deepCopyHelper(component)
        })
    }
    return result
}

const paste = () => {
    const copyDataValue = store.copyData
    if (!copyDataValue) return
    
    const data = deepCopyHelper(copyDataValue.data)
    console.log('Pasted component ID:', data.id)
    console.log('Original component ID:', copyDataValue.data.id)
    // IDs should be DIFFERENT!
    
    // ... rest of code ...
}
```

**Why it fails:**
```javascript
// If generateID() doesn't get called
const deepCopyHelper = (data) => {
    const result = deepCopy(data)
    // MISSING: result.id = generateID()
    return result  // ← Still has OLD ID!
}

// Results in duplicate IDs in componentData
```

**Fix:**
```javascript
// ContextMenu.vue
const deepCopyHelper = (data) => {
    const result = deepCopy(data)
    
    // ENSURE ID is regenerated
    if (!result.id) {
        result.id = generateID()
    } else {
        result.id = generateID()  // Always regenerate
    }
    
    if (result.component === 'Group') {
        result.propValue.forEach((component, i) => {
            result.propValue[i] = deepCopyHelper(component)
        })
    }
    return result
}
```

---

#### Possible Root Cause #4: AddCommand Not Executing
**When does this happen?**
- Command is created but component not added
- recordSnapshot doesn't trigger add

**How to detect:**
```javascript
// src/utils/history/commands/AddCommand.js
class AddCommand extends BaseCommand {
    async execute() {
        const store = await this._getStore()
        const componentToAdd = deepCopy(this.component)
        
        console.log('AddCommand.execute() called')
        console.log('Component to add:', componentToAdd)
        
        if (!componentToAdd.id) {
            componentToAdd.id = generateID()
        }
        
        this._addedId = componentToAdd.id
        
        console.log('Calling addComponentAtIndex with:', {
            component: componentToAdd,
            index: this.index
        })
        
        store.addComponentAtIndex({ 
            component: componentToAdd, 
            index: this.index 
        })
    }
}
```

**Fix:** Ensure commands execute in right order:

```javascript
// ContextMenu.vue
const paste = () => {
    const copyDataValue = store.copyData
    if (!copyDataValue) return
    
    const data = deepCopyHelper(copyDataValue.data)
    data.style.top = menuTop.value
    data.style.left = menuLeft.value
    
    const command = new AddCommand({
        component: data,
        index: undefined,  // ← Add to end
    })
    
    console.log('Recording snapshot with AddCommand')
    store.recordSnapshot(command)
    console.log('After recordSnapshot, componentData:', store.componentData)
}
```

---

## 🧪 COMPREHENSIVE DEBUG CHECKLIST

### For Delete Not Working:

```
Tier 1 - Basic Checks
☐ Right-click appears at correct position?
☐ Menu shows "Delete" option?
☐ Component is NOT locked (shows delete, not unlock)?

Tier 2 - Selection Checks
☐ store.curComponent exists and is valid?
☐ store.curComponentIndex is a valid number?
☐ store.curComponentIndex < componentData.length?

Tier 3 - Command Checks
☐ DeleteCommand is created successfully?
☐ DeleteCommand.execute() is called?
☐ store.deleteComponentById() is called?

Tier 4 - State Checks
☐ componentData array is updated (component removed)?
☐ curComponent is cleared after delete?
☐ Command is pushed to undoStack?

Tier 5 - Undo/Redo Checks
☐ Ctrl+Z (undo) restores component?
☐ Component data saved in command?
☐ Component restored at correct index?
```

### For Paste Not Working:

```
Tier 1 - Copy Checks
☐ You clicked Copy first?
☐ store.copyData is populated after copy?
☐ copyData.data has complete component info?

Tier 2 - Menu Checks
☐ Menu coordinates are valid numbers?
☐ Menu coordinates relative to editor (0-1200)?
☐ Paste option visible when menu shows?

Tier 3 - Paste Checks
☐ store.copyData still exists before paste?
☐ deepCopyHelper() generates new ID?
☐ Pasted component has different ID than original?

Tier 4 - Position Checks
☐ data.style.top/left are numbers?
☐ Pasted component appears on visible canvas area?
☐ Position is at menuTop/menuLeft or nearby?

Tier 5 - State Checks
☐ componentData has new component?
☐ New component has unique ID?
☐ Component properties are preserved?
```

---

## 🔧 QUICK FIXES (Try These First)

### Fix #1: Ensure Component Selection
```javascript
// Editor.vue - handleContextMenu()
// ADD BEFORE store.showContextMenu()

const component = componentData.value.find(c => c.id === (e.target.closest('[data-component-id]')?.dataset?.componentId))
if (component) {
    store.setCurComponent({ 
        component, 
        index: componentData.value.indexOf(component) 
    })
}
```

### Fix #2: Ensure Menu Position Valid
```javascript
// Editor.vue - handleContextMenu()
// ADD AFTER position calculation

const minTop = 0, maxTop = canvasStyleData.value.height
const minLeft = 0, maxLeft = canvasStyleData.value.width

top = Math.max(minTop, Math.min(top, maxTop))
left = Math.max(minLeft, Math.min(left, maxLeft))
```

### Fix #3: Ensure Copy Data Exists
```javascript
// ContextMenu.vue - paste()
// ADD FIRST

if (!store.copyData) {
    toast('请先复制组件')
    return
}
```

### Fix #4: Validate Command Execution
```javascript
// ContextMenu.vue - deleteComponent()
// ADD LOGGING

const command = new DeleteCommand({...})
console.log('Command created:', command)
console.log('Before recordSnapshot:', store.componentData.length)
store.recordSnapshot(command)
console.log('After recordSnapshot:', store.componentData.length)
```

---

## 📝 SUMMARY TABLE

| Issue | Root Cause | Detection | Fix |
|-------|-----------|-----------|-----|
| Delete doesn't work | Component not selected | curComponent is null | Select before right-click |
| Delete doesn't work | Invalid index | curComponentIndex < 0 | Use findIndex() |
| Delete doesn't work | Async not awaited | Component still visible | Await command.execute() |
| Paste doesn't work | No copy first | copyData is null | Copy first, check store |
| Paste doesn't work | Bad coordinates | Pasted off-screen | Validate menuTop/Left |
| Paste doesn't work | No new ID | Duplicate IDs | Call generateID() |
| Paste doesn't work | Command not exec | No new component | Check AddCommand flow |
| Layer ops don't work | Duplicate component | Same ID after paste | Ensure new ID generated |

