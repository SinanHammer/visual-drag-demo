# Context Menu Implementation - Quick Reference

## 🎯 Three Entry Points for Operations

```
┌─────────────────────────────────────────────┐
│        RIGHT-CLICK CONTEXT MENU             │
├─────────────────────────────────────────────┤
│ Copy    │ Paste  │ Cut     │ Delete │ Lock  │
│ Up/Down │ Top/Bottom      │ Unlock │ ...   │
└──────────────┬──────────────────────────────┘
               │ Uses menuTop/menuLeft coordinates
               └─→ EXACT PASTE POSITION

┌─────────────────────────────────────────────┐
│      KEYBOARD SHORTCUTS                     │
├─────────────────────────────────────────────┤
│ Ctrl+C Copy  │ Ctrl+V Paste │ Ctrl+X Cut   │
│ Ctrl+D Delete│ Delete Key   │ Ctrl+L Lock  │
└──────────────┬──────────────────────────────┘
               │ Adds +10px offset to position
               └─→ OFFSET PASTE POSITION

┌─────────────────────────────────────────────┐
│      STORE METHOD CALLS                     │
├─────────────────────────────────────────────┤
│ store.copy() │ store.paste() │ store.cut()  │
│ store.delete() │ store.lock() │ ...         │
└──────────────┬──────────────────────────────┘
               │ Different param for position
               └─→ FLEXIBLE IMPLEMENTATION
```

---

## 📋 Component Lifecycle When Using Context Menu

### When User Right-Clicks:
```
Right-click Event (handleContextMenu in Editor)
  │
  ├─→ Calculate position relative to editor
  │   - Loop through parent nodes
  │   - Sum offsetLeft and offsetTop
  │   - Result: menuTop, menuLeft
  │
  └─→ store.showContextMenu({ top, left })
      - menuShow.value = true
      - menuTop.value = top
      - menuLeft.value = left
      - ContextMenu component renders
```

### When User Clicks a Menu Item:
```
Click Event (@click="deleteComponent")
  │
  ├─→ Check if component is valid
  │   if (!curComponent.value) return
  │
  ├─→ Create Command Object
  │   new DeleteCommand({
  │       componentId: curComponent.value.id,
  │       component: curComponent.value,  // Full copy
  │       index: curComponentIndex.value,
  │   })
  │
  └─→ store.recordSnapshot(command)
      - executeCommand(command)
      - command.execute() (async)
      - Push to undoStack
```

---

## 🔑 Key Issues & Detection

### Issue: Delete Not Working
```
Check these in order:

1. Context Menu appears?
   └─→ If NO: handleContextMenu not firing

2. curComponent is set?
   └─→ If NO: Right-click on component, not canvas

3. curComponentIndex is valid number?
   └─→ If NO: Index tracking broken

4. deleteComponentById called?
   └─→ Add console.log in store method

5. Draft splice happening?
   └─→ recordSnapshot(draft => draft.splice(index, 1))
```

### Issue: Paste Not Working
```
Check these in order:

1. You copied something first?
   └─→ If NO: store.copyData is null

2. store.copyData exists when pasting?
   └─→ If NO: Copy operation failed

3. menuTop/menuLeft are valid numbers?
   └─→ If NO: Position calculation broken

4. deepCopyHelper generates new IDs?
   └─→ result.id = generateID() must happen

5. AddCommand executes?
   └─→ store.addComponentAtIndex called
```

### Issue: Paste Position Wrong
```
Context Menu Paste:
  └─→ Uses: data.style.top = menuTop.value
             data.style.left = menuLeft.value

Keyboard Paste:
  └─→ Uses: data.style.top += 10
            data.style.left += 10
```

---

## 📊 Method Comparison Table

| Aspect | Context Menu | Keyboard | Store Direct |
|--------|-------------|----------|--------------|
| **Entry** | Right-click | Ctrl+key | Code call |
| **Position** | Menu coords | +10px offset | Varies |
| **Flow** | Menu → Store | Listener → Store | Direct |
| **Delete** | Delete cmd | Delete cmd | deleteComponent() |
| **Paste** | Menu paste | Keyboard paste | paste(isMouse) |
| **Undo** | Yes (Command) | Yes (Command) | Yes (Command) |

---

## 🔗 Critical Dependencies

```
ContextMenu.vue
├─→ REQUIRES: store.curComponent (which component?)
├─→ REQUIRES: store.curComponentIndex (position in array)
├─→ REQUIRES: store.copyData (for paste)
├─→ REQUIRES: store.menuTop/menuLeft (position to show menu)
└─→ REQUIRES: store.recordSnapshot (execute command)

shortcutKey.js
├─→ REQUIRES: window.onkeydown listener
├─→ REQUIRES: store.isInEdiotr (active in editor?)
├─→ REQUIRES: Ctrl/Cmd key tracking
└─→ REQUIRES: store.copyData (for paste)

store/index.js
├─→ REQUIRES: Immer produceWithPatches (mutation tracking)
├─→ REQUIRES: Command classes (DeleteCommand, AddCommand)
└─→ REQUIRES: componentData ref (actual data)
```

---

## 💾 Data Flow: Delete Operation

```
User clicks "Delete" in context menu
  │
  └─→ ContextMenu.deleteComponent()
      │
      └─→ Creates: new DeleteCommand({
            componentId, component, index
          })
      │
      └─→ store.recordSnapshot(command)
          │
          └─→ executeCommand(command)
              │
              └─→ command.execute()
                  │
                  └─→ store.deleteComponentById(id)
                      │
                      └─→ recordSnapshot(draft => {
                            draft.splice(index, 1)
                          })
                      │
                      └─→ Pushes SnapshotCommand to undoStack
```

---

## 💾 Data Flow: Paste Operation

```
User clicks "Paste" in context menu
  │
  └─→ ContextMenu.paste()
      │
      ├─→ Get: store.copyData
      │
      ├─→ deepCopyHelper(copyData.data)
      │   └─→ result.id = generateID() ← NEW ID!
      │
      ├─→ data.style.top = menuTop.value
      │   data.style.left = menuLeft.value
      │
      └─→ Creates: new AddCommand({ component: data })
          │
          └─→ store.recordSnapshot(command)
              │
              └─→ executeCommand(command)
                  │
                  └─→ command.execute()
                      │
                      └─→ store.addComponentAtIndex()
                          │
                          └─→ recordSnapshot(draft => {
                                draft.push(data)
                              })
                          │
                          └─→ Pushes SnapshotCommand to undoStack
```

---

## 🛠️ How to Debug

### 1. Check if Context Menu Shows
```javascript
// In ContextMenu.vue
console.log('curComponent:', curComponent.value)
console.log('menuShow:', menuShow.value)
console.log('menuTop:', menuTop.value)
console.log('menuLeft:', menuLeft.value)
```

### 2. Check if Delete Command Creates
```javascript
// In ContextMenu.vue deleteComponent()
const command = new DeleteCommand({...})
console.log('Delete command created:', command)
console.log('Component ID:', curComponent.value.id)
console.log('Component index:', curComponentIndex.value)
```

### 3. Check if Store Method Executes
```javascript
// In store/index.js deleteComponentById()
const deleteComponentById = (componentId) => {
    console.log('deleteComponentById called with:', componentId)
    const index = componentData.value.findIndex(c => c.id === componentId)
    console.log('Found index:', index)
    // ... rest of code
}
```

### 4. Check if recordSnapshot Works
```javascript
// In store/index.js recordSnapshot()
const recordSnapshot = (recipeOrCommand, description) => {
    console.log('recordSnapshot called:', description)
    console.log('Is command:', isCommand(recipeOrCommand))
    // ... rest of code
}
```

### 5. Check Undo Stack
```javascript
// In browser console
store = useMainStore()
console.log('Undo stack:', store.undoStack)
console.log('Can undo:', store.canUndo)
```

---

## ⚠️ Common Pitfalls

| Pitfall | Fix |
|---------|-----|
| **No component selected** | Right-click ON component, not canvas area |
| **curComponentIndex is null** | Ensure component is properly selected |
| **Paste position wrong** | Check menuTop/menuLeft calculation |
| **Delete doesn't undo** | Verify undoStack has command |
| **Copy/Paste empty** | Verify deepCopy() creates real copy |
| **Menu appears off-screen** | Check position calculation in handleContextMenu |
| **Lock/Unlock disabled** | Check component.isLock state |
| **Keyboard shortcuts ignore** | Verify isInEdiotr flag is true |

---

## 📍 File Location Quick Links

```
ContextMenu Logic:
  src/components/Editor/ContextMenu.vue          (UI & handlers)
  src/utils/history/commands/DeleteCommand.js    (delete logic)
  src/utils/history/commands/AddCommand.js       (paste logic)

Store/State:
  src/store/index.js                             (all actions)
  - copy() [line 509]
  - paste() [line 522]
  - cut() [line 554]
  - delete() [line 261]
  - lock()/unlock() [line 668/678]

Keyboard:
  src/utils/shortcutKey.js                       (keyboard handlers)
  - listenGlobalKeyDown() [line 61]
  - paste() [line 116]
  - deleteComponent() [line 204]

Trigger:
  src/components/Editor/index.vue                (right-click trigger)
  - handleContextMenu() [line 238]
  - @contextmenu handler [line 11]
```

---

## 🧪 Testing Checklist

- [ ] Right-click on component → Menu appears at correct position
- [ ] Click Copy → store.copyData is populated
- [ ] Click Paste → New component appears at menu coordinates
- [ ] Click Delete → Component removed, can undo
- [ ] Click Cut → Component removed and copied
- [ ] Paste after Cut → Clears clipboard
- [ ] Ctrl+Z → Undoes last action
- [ ] Ctrl+Y → Redoes undone action
- [ ] Keyboard Ctrl+C → Copies (same as menu Copy)
- [ ] Keyboard Ctrl+V → Pastes at +10px offset
- [ ] Delete key → Deletes selected component
- [ ] Lock component → Menu shows only "Unlock"
- [ ] Right-click on canvas (no component) → Only "Paste" option shows

