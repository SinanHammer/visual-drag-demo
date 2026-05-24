# Context Menu Implementation - Complete Analysis & Documentation

This directory now contains comprehensive documentation about the context menu implementation for the visual drag-and-drop editor. The analysis covers component selection issues, delete/paste functionality, and keyboard shortcuts.

## 📚 Documentation Files

### 1. **CONTEXT_MENU_ANALYSIS.md** (Primary Document)
**Size:** ~10KB | **Sections:** 10 | **Focus:** Comprehensive architecture

Complete technical analysis including:
- System architecture diagram
- Component implementation details
- Store state management
- Keyboard shortcut mapping
- Context menu trigger flow
- History command system
- Integration points
- Data flow diagrams
- File references

**Read this for:** Understanding the complete system architecture

---

### 2. **CONTEXT_MENU_QUICK_REF.md** (Quick Reference)
**Size:** ~8KB | **Sections:** 10 | **Focus:** Practical reference

Quick reference guide including:
- Three entry points for operations (menu, keyboard, store)
- Component lifecycle when using context menu
- Key issue detection checklist
- Method comparison table
- Critical dependencies
- Data flow diagrams
- Debugging guides
- Common pitfalls
- Testing checklist

**Read this for:** Quick lookup and practical debugging

---

### 3. **CONTEXT_MENU_ISSUES_AND_FIXES.md** (Troubleshooting)
**Size:** ~12KB | **Sections:** 8 | **Focus:** Problem solving

Comprehensive issue analysis including:
- Issue #1: Delete Not Working (4 root causes)
- Issue #2: Paste Not Working (4 root causes)
- Root cause detection methods
- Fix code samples
- Comprehensive debug checklist (5 tiers)
- Quick fixes (try first)
- Summary table

**Read this for:** Diagnosing and fixing specific problems

---

### 4. **CONTEXT_MENU_FILES_SUMMARY.md** (File Reference)
**Size:** ~7KB | **Sections:** 8 | **Focus:** File organization

Complete file reference including:
- Project structure overview
- Detailed file descriptions
- Key functions in each file
- Code samples for each file
- Integration flow diagram
- Testing patterns
- Quick navigation commands

**Read this for:** Finding specific code and understanding file organization

---

## 🎯 How to Use These Documents

### I want to understand the overall system
→ Start with **CONTEXT_MENU_ANALYSIS.md**

### I need to fix a bug quickly
→ Start with **CONTEXT_MENU_QUICK_REF.md**

### I'm debugging a specific issue
→ Use **CONTEXT_MENU_ISSUES_AND_FIXES.md**

### I need to find specific code
→ Use **CONTEXT_MENU_FILES_SUMMARY.md**

---

## 🔧 Quick Troubleshooting

### Delete doesn't work from context menu
```
1. Check: CONTEXT_MENU_QUICK_REF.md → Key Issues & Detection → Delete Not Working
2. Debug: CONTEXT_MENU_ISSUES_AND_FIXES.md → Issue #1
3. Fix: Follow tier-by-tier checklist
```

### Paste doesn't work from context menu
```
1. Check: CONTEXT_MENU_QUICK_REF.md → Key Issues & Detection → Paste Not Working
2. Debug: CONTEXT_MENU_ISSUES_AND_FIXES.md → Issue #2
3. Fix: Verify copyData exists, menu position valid
```

### Component not selected when menu appears
```
1. Check: CONTEXT_MENU_ISSUES_AND_FIXES.md → Issue #1 → Root Cause #1
2. Fix: Add component selection to handleContextMenu()
```

---

## 📊 Key Statistics

| Document | Content Type | Best For | Reading Time |
|----------|-------------|----------|--------------|
| CONTEXT_MENU_ANALYSIS.md | Architecture + Details | System understanding | 15-20 min |
| CONTEXT_MENU_QUICK_REF.md | Quick reference + Tables | Quick lookup | 5-10 min |
| CONTEXT_MENU_ISSUES_AND_FIXES.md | Troubleshooting guide | Problem solving | 10-15 min |
| CONTEXT_MENU_FILES_SUMMARY.md | File reference | Code navigation | 5-10 min |

---

## 🔍 Documentation Highlights

### Architecture Diagram
Shows three layers: User Interactions → Components → Store → Commands

### Data Flow Diagrams
Visual representation of:
- Copy operation flow
- Paste operation flow  
- Delete operation flow

### Root Cause Analysis
Each issue has 4-5 possible root causes with:
- Symptoms
- Detection method
- Why it happens
- Fix code sample

### Code Examples
Every section includes real code from the project showing:
- How to implement properly
- What can go wrong
- How to fix it

### Debug Checklists
5-tier debugging approach:
- Tier 1: Basic checks
- Tier 2: Selection checks
- Tier 3: Command checks
- Tier 4: State checks
- Tier 5: Undo/Redo checks

---

## 🎓 Learning Path

**For beginners:** Read in order
1. CONTEXT_MENU_QUICK_REF.md → Overview
2. CONTEXT_MENU_ANALYSIS.md → Details
3. CONTEXT_MENU_FILES_SUMMARY.md → Code

**For debugging:** Jump directly to
1. CONTEXT_MENU_ISSUES_AND_FIXES.md → Your issue
2. CONTEXT_MENU_QUICK_REF.md → Verification

**For implementation:** Use
1. CONTEXT_MENU_FILES_SUMMARY.md → File locations
2. CONTEXT_MENU_ANALYSIS.md → Integration patterns
3. Code samples from all docs

---

## 🚀 Key Takeaways

### Context Menu Operations Flow
```
Right-click → Calculate Position → Show Menu → Click Action → Create Command → Execute → Record History
```

### Three Entry Points
1. **Context Menu** (right-click) → Uses exact menu coordinates
2. **Keyboard** (Ctrl+key) → Uses +10px offset  
3. **Store Direct** → Varies by use case

### Critical Components
- **ContextMenu.vue** - UI and handlers
- **store/index.js** - State management
- **shortcutKey.js** - Keyboard handler
- **DeleteCommand/AddCommand** - Operation logic

### Most Common Issues
1. Component not selected when right-clicking
2. curComponentIndex null or invalid
3. copyData not set before paste
4. Menu coordinates invalid

---

## 📝 File Connections

```
handleContextMenu (Editor.vue)
    ↓
showContextMenu (store)
    ↓
ContextMenu.vue renders
    ↓
User clicks action → copy/paste/delete/lock/layer
    ↓
Store method or Command created
    ↓
recordSnapshot (store)
    ↓
Command.execute() or produceWithPatches
    ↓
State updated
    ↓
Vue re-renders
```

---

## 🧪 Testing Focus Areas

Based on documentation analysis, focus testing on:

1. **Component Selection**
   - Right-click selects correct component
   - Multiple components: correct one selected
   - Locked components: cannot delete

2. **Delete Operation**
   - Component removed from canvas
   - Can undo (Ctrl+Z)
   - Can redo (Ctrl+Y)
   - curComponentIndex cleared

3. **Copy/Paste**
   - Copy sets store.copyData
   - Paste creates new component with different ID
   - Paste at menu coordinates (context menu)
   - Paste at +10px offset (keyboard)

4. **Layer Operations**
   - Up/Down/Top/Bottom work correctly
   - Position updates in componentData
   - Can undo/redo

5. **Lock/Unlock**
   - Lock shows only unlock option
   - Cannot delete locked component
   - Can unlock (Ctrl+U)

---

## 🔗 Related Files to Review

**Core Implementation:**
- `src/components/Editor/ContextMenu.vue` - Menu UI
- `src/components/Editor/index.vue` - Menu trigger
- `src/store/index.js` - State & actions
- `src/utils/shortcutKey.js` - Keyboard handler

**Commands:**
- `src/utils/history/commands/DeleteCommand.js`
- `src/utils/history/commands/AddCommand.js`
- `src/utils/history/commands/LayerCommand.js`

**Utilities:**
- `src/utils/history/BaseCommand.js`
- `src/utils/generateID.js`
- `src/utils/utils.js` (deepCopy, swap)

---

## 💡 Implementation Tips

1. **Always use store.setCurComponent() when right-clicking**
   - Ensures component is properly selected before showing menu

2. **Always validate menu coordinates**
   - Check they're valid numbers
   - Ensure they're relative to editor canvas
   - Prevent NaN from offsetLeft/offsetTop

3. **Always regenerate IDs when pasting**
   - Call generateID() for pasted component
   - Handle nested components (groups)

4. **Always use Command pattern for operations**
   - Ensures undo/redo works
   - Proper history tracking
   - Consistent behavior across entry points

5. **Always check curComponent exists**
   - Many operations require component selection
   - Show user-friendly error if not selected

---

## ✅ Verification Checklist

After reading the documentation, verify you understand:

- [ ] How right-click context menu is triggered
- [ ] What store states are involved
- [ ] How commands record history
- [ ] Why delete might not work
- [ ] Why paste might not work
- [ ] Difference between keyboard and menu paste
- [ ] How undo/redo works
- [ ] What curComponentIndex is for
- [ ] Why generateID is important
- [ ] How keyboard shortcuts differ from menu

---

## 📞 Quick Reference

**Main Files:**
- Menu UI: `src/components/Editor/ContextMenu.vue`
- Menu trigger: `src/components/Editor/index.vue` (line 238)
- State: `src/store/index.js`
- Shortcuts: `src/utils/shortcutKey.js`

**Key Line Numbers:**
- store.copy(): line 509
- store.paste(): line 522
- store.cut(): line 554
- store.delete(): line 261
- store.lock()/unlock(): line 668/678

**Key Methods:**
- `handleContextMenu()` - Trigger
- `deleteComponent()` - Delete handler
- `paste()` - Paste handler
- `copy()` - Copy handler

---

## 🎯 Next Steps

1. **Read the primary analysis:** CONTEXT_MENU_ANALYSIS.md
2. **Review the quick reference:** CONTEXT_MENU_QUICK_REF.md  
3. **Look up your issue:** CONTEXT_MENU_ISSUES_AND_FIXES.md
4. **Find the code:** CONTEXT_MENU_FILES_SUMMARY.md
5. **Verify the fix:** Use testing checklist
6. **Test thoroughly:** Run through test cases

---

Generated: 2026-05-24
Last Updated: 2026-05-24

