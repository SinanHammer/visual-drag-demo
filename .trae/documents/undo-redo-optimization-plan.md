# 撤销/重做功能优化方案

## 一、现状分析

### 当前实现

* **全量快照模式**：每次操作后深拷贝整个 `componentData` 数组

* **问题**：数据冗余严重，内存占用高，大型页面场景下性能下降明显

### 涉及的操作类型

| 操作类型    | 触发位置                      | 数据变化范围             |
| ------- | ------------------------- | ------------------ |
| 组件移动    | Shape.vue                 | 单个组件的 top/left     |
| 组件缩放    | Shape.vue                 | 单个组件的 width/height |
| 组件旋转    | Shape.vue                 | 单个组件的 rotate       |
| 组件添加    | Home.vue, paste()         | 新增一个组件             |
| 组件删除    | deleteComponent()         | 删除一个组件             |
| 组件复制/粘贴 | paste()                   | 新增一个或多个组件          |
| 组件剪切    | cut()                     | 删除+新增              |
| 层级调整    | upComponent/downComponent | 组件位置交换             |
| 组合/拆分   | compose()/decompose()     | 多组件合并/拆分           |
| 样式修改    | CommonAttr.vue            | 单个组件样式属性           |
| 批量删除    | batchDeleteComponent()    | 删除多个组件             |

***

## 二、优化目标

1. **命令模式架构**：将操作封装为命令对象，支持 execute/undo
2. **增量快照**：只记录变化的部分，减少内存占用
3. **批量操作优化**：支持命令合并，减少快照数量
4. **向后兼容**：渐进式迁移，不影响现有功能

***

## 三、架构设计

### 3.1 核心类结构

```
src/utils/history/
├── index.js              # 导出入口
├── HistoryManager.js     # 命令管理器（撤销栈/重做栈）
├── commands/
│   ├── BaseCommand.js    # 命令基类
│   ├── MoveCommand.js    # 移动命令
│   ├── ResizeCommand.js  # 缩放命令
│   ├── RotateCommand.js  # 旋转命令
│   ├── AddCommand.js     # 添加命令
│   ├── DeleteCommand.js  # 删除命令
│   ├── StyleCommand.js   # 样式修改命令
│   ├── LayerCommand.js   # 层级调整命令
│   ├── GroupCommand.js   # 组合命令
│   ├── CompositeCommand.js # 复合命令（批量操作）
│   └── index.js          # 命令导出
└── SnapshotManager.js    # 增量快照管理器
```

### 3.2 命令基类设计

```javascript
// BaseCommand.js
class BaseCommand {
  constructor(options) {
    this.id = generateID()
    this.timestamp = Date.now()
    this.description = options.description || ''
  }

  // 执行命令
  execute() {
    throw new Error('execute must be implemented')
  }

  // 撤销命令
  undo() {
    throw new Error('undo must be implemented')
  }

  // 重做命令（默认等于 execute）
  redo() {
    return this.execute()
  }

  // 是否可合并
  canMerge(other) {
    return false
  }

  // 合并命令
  merge(other) {
    return this
  }
}
```

### 3.3 命令管理器设计

```javascript
// HistoryManager.js
class HistoryManager {
  constructor(options = {}) {
    this.undoStack = []           // 撤销栈
    this.redoStack = []           // 重做栈
    this.maxSize = options.maxSize || 50  // 最大历史记录数
    this.snapshotManager = new SnapshotManager()
  }

  // 执行并记录命令
  executeCommand(command) {
    command.execute()
    this.undoStack.push(command)
    this.redoStack = []  // 清空重做栈
    this.trimStack()
  }

  // 撤销
  undo() {
    const command = this.undoStack.pop()
    if (command) {
      command.undo()
      this.redoStack.push(command)
    }
  }

  // 重做
  redo() {
    const command = this.redoStack.pop()
    if (command) {
      command.redo()
      this.undoStack.push(command)
    }
  }

  // 清空历史
  clear() {
    this.undoStack = []
    this.redoStack = []
  }

  // 限制栈大小
  trimStack() {
    if (this.undoStack.length > this.maxSize) {
      this.undoStack.shift()
    }
  }
}
```

### 3.4 具体命令实现示例

#### 移动命令（增量快照）

```javascript
// MoveCommand.js
class MoveCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.componentId = options.componentId
    // 只记录变化的位置信息（增量）
    this.prevPosition = { top: options.prevTop, left: options.prevLeft }
    this.newPosition = { top: options.newTop, left: options.newLeft }
  }

  execute() {
    const store = useMainStore()
    store.updateComponentPosition(this.componentId, this.newPosition)
  }

  undo() {
    const store = useMainStore()
    store.updateComponentPosition(this.componentId, this.prevPosition)
  }

  // 连续移动可合并
  canMerge(other) {
    return other instanceof MoveCommand && 
           other.componentId === this.componentId
  }

  merge(other) {
    this.newPosition = other.newPosition
    return this
  }
}
```

#### 样式修改命令

```javascript
// StyleCommand.js
class StyleCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.componentId = options.componentId
    // 增量：只记录变化的样式属性
    this.prevStyle = { ...options.prevStyle }
    this.newStyle = { ...options.newStyle }
  }

  execute() {
    const store = useMainStore()
    store.updateComponentStyle(this.componentId, this.newStyle)
  }

  undo() {
    const store = useMainStore()
    store.updateComponentStyle(this.componentId, this.prevStyle)
  }
}
```

#### 复合命令（批量操作）

```javascript
// CompositeCommand.js
class CompositeCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.commands = options.commands || []
  }

  addCommand(command) {
    this.commands.push(command)
  }

  execute() {
    this.commands.forEach(cmd => cmd.execute())
  }

  undo() {
    // 逆序撤销
    for (let i = this.commands.length - 1; i >= 0; i--) {
      this.commands[i].undo()
    }
  }
}
```

### 3.5 增量快照管理器

```javascript
// SnapshotManager.js
class SnapshotManager {
  constructor() {
    this.snapshots = new Map()  // componentId -> snapshot
  }

  // 创建组件增量快照
  createSnapshot(component, changedFields) {
    const snapshot = {}
    changedFields.forEach(field => {
      snapshot[field] = deepCopy(getValueByPath(component, field))
    })
    return snapshot
  }

  // 应用快照
  applySnapshot(componentId, snapshot) {
    const store = useMainStore()
    const component = store.getComponentById(componentId)
    if (component) {
      Object.keys(snapshot).forEach(field => {
        setValueByPath(component, field, snapshot[field])
      })
    }
  }
}
```

***

## 四、Store 改造方案

### 4.1 新增 history 状态和方法

```javascript
// store/index.js 改造
import { HistoryManager } from '@/utils/history'

export const useMainStore = defineStore('main', () => {
  // 新增：命令管理器实例
  const historyManager = new HistoryManager({ maxSize: 50 })

  // 保留：兼容旧代码（可选，渐进迁移后可删除）
  const snapshotData = ref([])
  const snapshotIndex = ref(-1)

  // 新增：执行命令
  const executeCommand = (command) => {
    historyManager.executeCommand(command)
  }

  // 改造：撤销
  const undo = () => {
    historyManager.undo()
  }

  // 改造：重做
  const redo = () => {
    historyManager.redo()
  }

  // 新增：批量执行命令
  const executeComposite = (commands) => {
    const composite = new CompositeCommand({ commands })
    executeCommand(composite)
  }

  return {
    // ...existing
    historyManager,
    executeCommand,
    executeComposite,
    undo,
    redo,
  }
})
```

### 4.2 新增组件操作方法

```javascript
// store/index.js 新增方法
const updateComponentPosition = (componentId, position) => {
  const component = componentData.value.find(c => c.id === componentId)
  if (component) {
    Object.assign(component.style, position)
  }
}

const updateComponentStyle = (componentId, style) => {
  const component = componentData.value.find(c => c.id === componentId)
  if (component) {
    Object.assign(component.style, style)
  }
}

const getComponentById = (componentId) => {
  return componentData.value.find(c => c.id === componentId)
}
```

***

## 五、迁移策略

### 5.1 渐进式迁移步骤

| 阶段  | 内容               | 影响范围           |
| --- | ---------------- | -------------- |
| 阶段1 | 搭建命令模式基础设施       | 新增文件，无影响       |
| 阶段2 | 迁移高频操作（移动/缩放/旋转） | Shape.vue      |
| 阶段3 | 迁移组件操作（添加/删除/复制） | 多个组件           |
| 阶段4 | 迁移样式修改操作         | CommonAttr.vue |
| 阶段5 | 迁移批量操作（组合/拆分）    | store          |
| 阶段6 | 移除旧快照代码          | 清理冗余代码         |

### 5.2 兼容层设计

```javascript
// 兼容旧的 recordSnapshot 调用
const recordSnapshot = (command) => {
  if (command) {
    // 新模式：传入命令对象
    executeCommand(command)
  } else {
    // 旧模式：全量快照（兼容未迁移的代码）
    let copyData = deepCopy(componentData.value)
    snapshotData.value[++snapshotIndex.value] = copyData
  }
}
```

***

## 六、性能对比预估

### 场景：10个组件，50次操作

| 指标    | 全量快照       | 命令模式+增量   |
| ----- | ---------- | --------- |
| 内存占用  | \~500个组件对象 | \~50个命令对象 |
| 撤销速度  | O(n) 深拷贝   | O(1) 直接应用 |
| 代码复杂度 | 低          | 中         |
| 可扩展性  | 差          | 好         |

### 内存估算

* 全量快照：每个组件约 2KB，50次操作 = 10 × 2KB × 50 = 1MB

* 增量快照：每个命令约 0.1KB，50次操作 = 0.1KB × 50 = 5KB

* **内存节省约 95%**

***

## 七、实现任务清单

### 阶段1：基础设施搭建

* [ ] 创建 `src/utils/history/` 目录结构

* [ ] 实现 `BaseCommand.js` 命令基类

* [ ] 实现 `HistoryManager.js` 命令管理器

* [ ] 实现 `SnapshotManager.js` 增量快照管理器

### 阶段2：核心命令实现

* [ ] 实现 `MoveCommand.js` 移动命令

* [ ] 实现 `ResizeCommand.js` 缩放命令

* [ ] 实现 `RotateCommand.js` 旋转命令

* [ ] 实现 `AddCommand.js` 添加命令

* [ ] 实现 `DeleteCommand.js` 删除命令

* [ ] 实现 `StyleCommand.js` 样式修改命令

* [ ] 实现 `LayerCommand.js` 层级调整命令

* [ ] 实现 `GroupCommand.js` 组合/拆分命令

* [ ] 实现 `CompositeCommand.js` 复合命令

### 阶段3：Store 改造

* [ ] 在 store 中集成 HistoryManager

* [ ] 新增 `executeCommand` 方法

* [ ] 新增 `updateComponentPosition` 方法

* [ ] 新增 `updateComponentStyle` 方法

* [ ] 改造 `undo/redo` 方法

* [ ] 添加兼容层支持旧代码

### 阶段4：组件迁移

* [ ] 迁移 Shape.vue 拖拽操作

* [ ] 迁移 Shape.vue 缩放操作

* [ ] 迁移 Shape.vue 旋转操作

* [ ] 迁移 ContextMenu.vue 操作

* [ ] 迁移 CommonAttr.vue 样式修改

* [ ] 迁移 shortcutKey.js 快捷键操作

* [ ] 迁移 RealTimeComponentList.vue 操作

* [ ] 迁移 Toolbar.vue 操作

### 阶段5：测试与清理

* [ ] 编写单元测试

* [ ] 集成测试

* [ ] 移除旧的快照代码

* [ ] 更新文档

***

## 八、风险与应对

| 风险        | 影响 | 应对措施            |
| --------- | -- | --------------- |
| 迁移过程中功能异常 | 高  | 渐进式迁移，保留兼容层     |
| 命令合并逻辑错误  | 中  | 限制合并条件，添加单元测试   |
| 内存泄漏      | 中  | 命令对象及时释放，限制栈大小  |
| 学习成本      | 低  | 提供清晰的 API 文档和示例 |

