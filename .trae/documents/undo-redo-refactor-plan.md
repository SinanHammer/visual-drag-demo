# 撤销/重做模块重构计划

## 一、设计目标

**核心设计理念：命令模式结合增量快照**

1. **所有操作抽象为 Command 对象** - 统一入口，职责清晰
2. **简单操作：Command 直接存储状态差异** - 如 MoveCommand 存储 prevPosition/newPosition
3. **复杂操作：Command 内部使用增量快照** - 只存储变化的节点，优化内存
4. **灵活的撤销/重做粒度** - 通过 Command 的 canMerge/merge 控制

## 二、架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                      调用层（组件/Store）                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│        executeCommand(command)  ← 统一入口                   │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                        Command 层                            │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              简单操作 Command                          │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │  │
│  │  │MoveCommand  │  │ResizeCommand│  │StyleCommand │   │  │
│  │  │存储:        │  │存储:        │  │存储:        │   │  │
│  │  │prevPosition │  │prevStyle    │  │prevStyle    │   │  │
│  │  │newPosition  │  │newStyle     │  │newStyle     │   │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              复杂操作 Command（增量快照）               │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │  │
│  │  │ComposeCmd   │  │DecomposeCmd │  │BatchDeleteCmd│  │  │
│  │  │存储:        │  │存储:        │  │存储:        │   │  │
│  │  │patches      │  │patches      │  │patches      │   │  │
│  │  │inversePatches│ │inversePatches│ │inversePatches│  │  │
│  │  │(只存变化节点)│  │(只存变化节点)│  │(只存变化节点)│  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                      HistoryManager                         │
│                                                             │
│  undoStack: [Command, Command, Command, ...]               │
│  redoStack: [Command, Command, Command, ...]               │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 三、核心设计原则

### 3.1 简单操作 vs 复杂操作

| 类型       | 定义          | 存储方式          | 示例         |
| -------- | ----------- | ------------- | ---------- |
| **简单操作** | 单一组件、少量属性变更 | 直接存储 prev/new | 移动、缩放、样式修改 |
| **复杂操作** | 多组件、批量变更    | 增量快照（patches） | 组合、解组、批量删除 |

### 3.2 简单操作 Command 设计

```javascript
// 移动组件 - 只存储位置差异
class MoveCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.componentId = options.componentId
        this.prevPosition = { top: options.prevTop, left: options.prevLeft }
        this.newPosition = { top: options.newTop, left: options.newLeft }
        // ↑ 只存储 4 个数字，内存占用极小
    }
    
    async execute() {
        store.updateComponentPosition(this.componentId, this.newPosition)
    }
    
    async undo() {
        store.updateComponentPosition(this.componentId, this.prevPosition)
    }
    
    canMerge(other) {
        return other instanceof MoveCommand && 
               other.componentId === this.componentId
    }
}
```

### 3.3 复杂操作 Command 设计（增量快照）

```javascript
// 组合组件 - 使用 Immer 增量快照
class ComposeCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.patches = options.patches           // 正向补丁（重做）
        this.inversePatches = options.inversePatches  // 反向补丁（撤销）
        // ↑ 只存储变化的节点，而不是整个组件树
    }
    
    async execute() {
        const newState = applyPatches(componentData, this.patches)
        store.setComponentData(newState)
    }
    
    async undo() {
        const newState = applyPatches(componentData, this.inversePatches)
        store.setComponentData(newState)
    }
    
    canMerge(other) {
        return false  // 复杂操作不合并
    }
    
    // 工厂方法：从操作创建
    static fromOperation(componentData, operation) {
        const [nextState, patches, inversePatches] = produceWithPatches(
            componentData,
            draft => operation(draft)
        )
        return new ComposeCommand({ patches, inversePatches })
    }
}
```

## 四、具体实现

### 4.1 简单操作 Command（直接存储差异）

```javascript
// 移动组件
class MoveCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'move'
        this.componentId = options.componentId
        this.prevPosition = { top: options.prevTop, left: options.prevLeft }
        this.newPosition = { top: options.newTop, left: options.newLeft }
    }
}

// 缩放组件
class ResizeCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'resize'
        this.componentId = options.componentId
        this.prevStyle = { width, height, top, left }
        this.newStyle = { width, height, top, left }
    }
}

// 样式修改
class StyleCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'style'
        this.componentId = options.componentId
        this.prevStyle = { ...options.prevStyle }
        this.newStyle = { ...options.newStyle }
    }
}

// 添加组件
class AddCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'add'
        this.component = options.component
        this.index = options.index
    }
}

// 删除组件
class DeleteCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'delete'
        this.componentId = options.componentId
        this.component = options.component  // 存储被删除组件（用于恢复）
        this.index = options.index
    }
}
```

### 4.2 复杂操作 Command（增量快照）

```javascript
// 组合组件
class ComposeCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'compose'
        this.patches = options.patches
        this.inversePatches = options.inversePatches
    }
    
    static create(componentData, selectedComponents) {
        const [nextState, patches, inversePatches] = produceWithPatches(
            componentData,
            draft => {
                // 删除选中组件
                selectedComponents.forEach(comp => {
                    const idx = draft.findIndex(c => c.id === comp.id)
                    if (idx !== -1) draft.splice(idx, 1)
                })
                // 添加组合组件
                draft.push(createGroupComponent(selectedComponents))
            }
        )
        return { command: new ComposeCommand({ patches, inversePatches }), nextState }
    }
}

// 解组组件
class DecomposeCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'decompose'
        this.patches = options.patches
        this.inversePatches = options.inversePatches
    }
}

// 批量删除
class BatchDeleteCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'batchDelete'
        this.patches = options.patches
        this.inversePatches = options.inversePatches
    }
}
```

### 4.3 统一的 Store 接口

```javascript
// store/index.js

// 统一入口
const executeCommand = (command) => {
    const lastSnapshot = undoStack.value[undoStack.value.length - 1]
    
    // 检查是否可以合并
    if (lastSnapshot && lastSnapshot.command.canMerge(command)) {
        lastSnapshot.command.merge(command)
        lastSnapshot.timestamp = Date.now()
        return
    }
    
    // 新增记录
    undoStack.value.push({
        command,
        description: command.description,
        timestamp: Date.now()
    })
    redoStack.value = []
    trimStack()
}

// 简单操作：直接创建 Command
const updateComponentPosition = (componentId, position) => {
    // 不记录历史，供 Command 调用
    const component = componentData.value.find(c => c.id === componentId)
    if (component) {
        component.style.top = position.top
        component.style.left = position.left
    }
}

// 复杂操作：使用增量快照 Command
const compose = () => {
    const { command, nextState } = ComposeCommand.create(
        componentData.value,
        areaData.value.components
    )
    componentData.value = nextState
    executeCommand(command)
}
```

## 五、实施步骤

### 阶段1：创建复杂操作 Command 类

1. 新建 `ComposeCommand` - 组合组件（增量快照）
2. 新建 `DecomposeCommand` - 解组组件（增量快照）
3. 新建 `BatchDeleteCommand` - 批量删除（增量快照）
4. 新建 `LayerCommand` - 图层调整（增量快照）

### 阶段2：重构 Store 历史记录方法

1. 新增 `executeCommand` 方法作为统一入口
2. 简化 `undo`/`redo` 方法（移除 isCommand 判断）
3. 迁移 `compose`/`decompose`/`batchDelete` 等复杂操作

### 阶段3：迁移简单操作

1. 确认现有 MoveCommand/ResizeCommand/StyleCommand/AddCommand/DeleteCommand 正常工作
2. 迁移外部组件调用（Shape.vue, shortcutKey.js 等）

### 阶段4：清理与优化

1. 移除 `recordSnapshot` 的 recipe 分支
2. 移除 `isCommand` 标记
3. 更新文档

## 六、文件改动清单

| 文件                                                 | 改动内容            |
| -------------------------------------------------- | --------------- |
| `src/utils/history/commands/ComposeCommand.js`     | 新建：组合组件命令（增量快照） |
| `src/utils/history/commands/DecomposeCommand.js`   | 新建：解组组件命令（增量快照） |
| `src/utils/history/commands/BatchDeleteCommand.js` | 新建：批量删除命令（增量快照） |
| `src/utils/history/commands/LayerCommand.js`       | 新建：图层调整命令（增量快照） |
| `src/utils/history/commands/index.js`              | 导出新命令           |
| `src/store/index.js`                               | 重构历史记录方法，迁移复杂操作 |

## 七、最终实现效果

### 7.1 统一的 Command 架构

**所有操作都抽象为 Command 对象，但存储方式不同：**

```javascript
// 简单操作：直接存储状态差异
class MoveCommand {
    componentId: 'comp-001'
    prevPosition: { top: 100, left: 200 }  // 只存 4 个数字
    newPosition: { top: 150, left: 250 }
}

// 复杂操作：增量快照（只存储变化的节点）
class ComposeCommand {
    patches: [
        { op: 'remove', path: ['components', 0] },
        { op: 'remove', path: ['components', 1] },
        { op: 'add', path: ['components', 2], value: {...} }
    ]
    inversePatches: [...]  // 反向补丁
}
```

### 7.2 内存优化效果

**场景：组合 10 个组件**

| 方案     | 存储内容                | 内存占用    |
| ------ | ------------------- | ------- |
| 全量快照   | 10 个组件的完整数据         | \~20KB  |
| 增量快照   | 删除 10 个 + 添加 1 个的补丁 | \~2KB   |
| **节省** | -                   | **90%** |

### 7.3 撤销/重做流程

```
用户操作
    ↓
判断操作类型
    ├─ 简单操作（单组件、少属性）
    │      ↓
    │  创建专用 Command（MoveCommand/StyleCommand 等）
    │      ↓
    │  存储 prev/new 状态差异
    │
    └─ 复杂操作（多组件、批量变更）
           ↓
       创建增量快照 Command（ComposeCommand 等）
           ↓
       使用 Immer produceWithPatches 生成 patches
           ↓
       只存储变化的节点
    ↓
executeCommand(command)
    ↓
检查 canMerge → 可合并 → merge() 更新现有记录
              → 不可合并 → push 新记录
```

### 7.4 代码示例对比

**改动前（混乱）：**

```javascript
// 组合组件 - 用 Immer recipe
const compose = () => {
    recordSnapshot(draft => {
        idsToDelete.forEach(id => {
            const idx = draft.findIndex(c => c.id === id)
            if (idx !== -1) draft.splice(idx, 1)
        })
        draft.push(groupComponent)
    }, '组合组件')
}

// 移动组件 - 用 Command
const command = new MoveCommand({...})
store.recordSnapshot(command)
```

**改动后（统一）：**

```javascript
// 组合组件 - 用 ComposeCommand（增量快照）
const compose = () => {
    const { command, nextState } = ComposeCommand.create(
        componentData.value,
        selectedComponents
    )
    componentData.value = nextState
    executeCommand(command)
}

// 移动组件 - 用 MoveCommand（状态差异）
const onDragEnd = () => {
    const command = new MoveCommand({
        componentId,
        prevPosition,
        newPosition
    })
    executeCommand(command)
}
```

## 八、优势总结

| 维度        | 改动前      | 改动后             |
| --------- | -------- | --------------- |
| **概念统一性** | 两种模式混合   | 纯 Command 模式    |
| **存储策略**  | 不区分简单/复杂 | 简单存差异，复杂存快照     |
| **内存占用**  | 复杂操作存全量  | 复杂操作存增量         |
| **合并控制**  | 部分操作无法控制 | 每个 Command 自主控制 |
| **扩展性**   | 需考虑用哪种模式 | 新建 Command 类即可  |

## 九、设计理念总结

**命令模式结合增量快照的核心思想：**

1. **统一抽象** - 所有操作都是 Command，调用方式一致
2. **分层存储** - 简单操作存差异，复杂操作存快照
3. **按需优化** - 不是所有操作都需要增量快照，简单操作直接存更高效
4. **灵活合并** - 每个 Command 自主决定合并策略

