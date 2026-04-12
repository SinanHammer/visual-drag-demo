# 撤销/重做功能优化文档

## 一、背景与问题

### 原有实现
项目原有撤销/重做功能采用**全量快照模式**，每次操作后深拷贝整个 `componentData` 数组存入快照栈。

### 存在问题
1. **数据冗余严重**：每次操作只改变极少数据，但保存了整个画布状态
2. **内存占用高**：大型页面场景下内存压力明显
3. **性能下降**：频繁深拷贝影响操作流畅度

### 问题示例
```
操作1: 移动组件A位置  → 保存全部10个组件
操作2: 修改组件B颜色  → 保存全部10个组件
操作3: 调整组件C大小  → 保存全部10个组件
...
```

---

## 二、优化方案

采用**命令模式 + 增量快照**混合架构：

1. **命令模式架构**：将操作封装为命令对象，支持 execute/undo
2. **增量快照**：只记录变化的部分，减少内存占用
3. **批量操作优化**：支持命令合并，减少快照数量
4. **向后兼容**：渐进式迁移，不影响现有功能

---

## 三、架构设计

### 3.1 目录结构

```
src/utils/history/
├── index.js              # 导出入口
├── BaseCommand.js        # 命令基类
├── HistoryManager.js     # 命令管理器（撤销栈/重做栈）
├── SnapshotManager.js    # 增量快照管理器
└── commands/
    ├── MoveCommand.js    # 移动命令
    ├── ResizeCommand.js  # 缩放命令
    ├── RotateCommand.js  # 旋转命令
    ├── AddCommand.js     # 添加命令
    ├── DeleteCommand.js  # 删除命令
    ├── StyleCommand.js   # 样式修改命令
    ├── LayerCommand.js   # 层级调整命令
    ├── GroupCommand.js   # 组合命令
    ├── CompositeCommand.js # 复合命令（批量操作）
    └── index.js          # 命令导出
```

### 3.2 核心类说明

#### BaseCommand（命令基类）
```javascript
class BaseCommand {
  constructor(options) {
    this.id = generateID()
    this.timestamp = Date.now()
    this.description = options.description || ''
  }

  execute() { /* 执行命令 */ }
  undo() { /* 撤销命令 */ }
  redo() { /* 重做命令 */ }
  canMerge(other) { /* 是否可合并 */ }
  merge(other) { /* 合并命令 */ }
}
```

#### HistoryManager（命令管理器）
```javascript
class HistoryManager {
  constructor(options = {}) {
    this.undoStack = []           // 撤销栈
    this.redoStack = []           // 重做栈
    this.maxSize = options.maxSize || 50
  }

  executeCommand(command) { /* 执行并记录命令 */ }
  undo() { /* 撤销 */ }
  redo() { /* 重做 */ }
  canUndo() { /* 是否可撤销 */ }
  canRedo() { /* 是否可重做 */ }
}
```

### 3.3 命令类型

| 命令类 | 用途 | 增量数据 |
|--------|------|---------|
| MoveCommand | 组件移动 | top, left |
| ResizeCommand | 组件缩放 | width, height, top, left |
| RotateCommand | 组件旋转 | rotate |
| AddCommand | 组件添加 | 新组件数据 |
| DeleteCommand | 组件删除 | 被删除组件数据 |
| StyleCommand | 样式修改 | 变化的样式属性 |
| LayerCommand | 层级调整 | prevIndex, newIndex |
| GroupCommand | 组合/拆分 | 组件关系数据 |
| CompositeCommand | 批量操作 | 多个命令组合 |

---

## 四、使用示例

### 4.1 创建移动命令
```javascript
import { MoveCommand } from '@/utils/history'

const command = new MoveCommand({
  componentId: 'component-123',
  prevTop: 100,
  prevLeft: 200,
  newTop: 150,
  newLeft: 250,
})
store.recordSnapshot(command)
```

### 4.2 创建样式修改命令
```javascript
import { StyleCommand } from '@/utils/history'

const command = new StyleCommand({
  componentId: 'component-123',
  prevStyle: { color: '#fff', fontSize: 14 },
  newStyle: { color: '#000', fontSize: 16 },
})
store.recordSnapshot(command)
```

### 4.3 批量操作
```javascript
import { CompositeCommand, MoveCommand, StyleCommand } from '@/utils/history'

const composite = new CompositeCommand({
  commands: [
    new MoveCommand({ /* ... */ }),
    new StyleCommand({ /* ... */ }),
  ]
})
store.recordSnapshot(composite)
```

---

## 五、性能对比

### 场景：10个组件，50次操作

| 指标 | 全量快照 | 命令模式+增量 |
|-----|---------|--------------|
| 内存占用 | ~500个组件对象 | ~50个命令对象 |
| 撤销速度 | O(n) 深拷贝 | O(1) 直接应用 |
| 代码复杂度 | 低 | 中 |
| 可扩展性 | 差 | 好 |

### 内存估算
- 全量快照：每个组件约 2KB，50次操作 = 10 × 2KB × 50 = **1MB**
- 增量快照：每个命令约 0.1KB，50次操作 = 0.1KB × 50 = **5KB**
- **内存节省约 95%**

---

## 六、迁移文件清单

### Store 改造
- `src/store/index.js` - 集成 HistoryManager，新增相关方法

### 组件迁移
- `src/components/Editor/Shape.vue` - 拖拽、缩放、旋转操作
- `src/components/Editor/ContextMenu.vue` - 删除、粘贴、层级调整操作
- `src/custom-component/common/CommonAttr.vue` - 样式修改操作
- `src/utils/shortcutKey.js` - 快捷键删除、粘贴操作

---

## 七、API 参考

### Store 新增方法

| 方法名 | 参数 | 说明 |
|--------|------|------|
| executeCommand | command | 执行并记录命令 |
| executeComposite | commands[] | 批量执行命令 |
| updateComponentPosition | componentId, position | 更新组件位置 |
| updateComponentStyle | componentId, style | 更新组件样式 |
| getComponentById | componentId | 根据ID获取组件 |
| deleteComponentById | componentId | 根据ID删除组件 |
| addComponentAtIndex | component, index | 在指定位置添加组件 |
| setComponentIndex | componentId, newIndex | 设置组件层级 |

### 兼容性说明

新的 `recordSnapshot` 方法支持两种调用方式：

```javascript
// 新模式：传入命令对象
store.recordSnapshot(command)

// 旧模式：全量快照（兼容未迁移的代码）
store.recordSnapshot()
```

---

## 八、后续优化方向

1. **命令持久化**：支持将历史记录保存到 localStorage
2. **命令压缩**：对连续相似命令进行压缩
3. **分支历史**：支持历史分支切换
4. **可视化调试**：提供历史记录可视化面板
