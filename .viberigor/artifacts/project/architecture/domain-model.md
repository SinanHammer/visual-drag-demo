# visual-drag-demo 术语表

本项目的领域语言。整理自代码现状（component-list.js、component.schema.js、store/index.js），统一代码、文档与对话中的叫法。

## Language

### 画布与组件

**画布（Canvas）**:
承载全部 **组件** 的编辑区域，有自己的尺寸、缩放与背景样式（canvasStyleData）。保存后成为 **画布文档**。
_Avoid_: 页面、场景

**组件（Component）**:
画布上的一个可交互元素，有唯一 id、类型（21 种白名单之一）、默认内容 **propValue**、样式 style/commonStyle 和 **组件属性 commonAttr**。由 **组件库** 提供。
_Avoid_: 控件、元素（指代单个组件时）

**组件库（component-list）**:
全部可用组件类型的清单与默认数据（src/custom-component/component-list.js），按左侧列表分组展示。新增组件必须在此登记。
_Avoid_: 组件列表（指左侧 UI 时可用"左侧列表"）

**propValue**:
组件的业务内容数据（如文本内容、图表配置、图片地址）。每个组件目录的 Component.vue 渲染它，Attr.vue 编辑它。
_Avoid_: 内容、数据（泛指时）

**组件属性（commonAttr）**:
组件的非样式属性集合：animations、events、linkage、groupStyle、isLock、isHide。
_Avoid_: 高级属性

### 组合与图层

**组合（Group）**:
由多个 **组件** 合成的特殊组件，propValue 为子组件数组，子组件相对坐标存于 groupStyle。Ctrl+G 合成，Ctrl+B 拆分。
_Avoid_: 分组（左侧列表的分组不叫这个）

**拆分（Decompose）**:
把 **组合** 还原为其子组件。
_Avoid_: 解散、ungroup

**图层操作（Layer）**:
调整组件在 componentData 数组中的顺序（上移/下移/置顶/置底）。
_Avoid_: 层级（指 z-index 时易混淆，z-index 属于 style）

### 历史与快照

**快照（Snapshot）**:
一次画布变更的 immer patch 记录，包成 **命令** 压入 undoStack。
_Avoid_: 备份、历史记录（泛指时）

**命令（Command）**:
可执行 undo/redo 的变更单元（BaseCommand 子类），HistoryManager 的栈中元素。
_Avoid_: 操作、action（store 的 action 不叫命令）

### AI 生成

**AI 生成（AI Generation）**:
用户输入提示词，经 ai-backend 调 LLM 产出候选 **组件** 数组，经三段校验后由用户确认插入画布。
_Avoid_: 智能生成、自动生成

**画布文档（Canvas Document）**:
localStorage 中的版本化持久化格式 `{ version: 1, components, canvasStyle }`（canvasPersistence.js）。
_Avoid_: 保存数据、canvasData（旧键名，仅迁移期兼容）

### 联动与交互

**联动（Linkage）**:
组件通过 eventBus 事件（v-click/v-hover/gis:*）触发其他组件样式变化的数据配置。
_Avoid_: 交互、事件（events 指跳转/弹窗行为，二者不同）

**事件（Event）**:
组件点击时执行的行为（redirect 跳转、alert 弹窗），存于 commonAttr.events。
_Avoid_: 回调
