# Visual Drag Demo · 架构文档

> 一个基于 Vue 3 的低代码可视化拖拽编辑器，支持组件拖拽布局、属性/事件/动画配置、撤销重做、AI 一键生成 GIS 大屏等能力。本文从模块依赖、核心数据流、历史记录命令模式、技术栈四个维度梳理整体架构。

- 交互式主图：[`./index.html`](./index.html)
- 概览缩略图：![缩略图](./architecture-thumbnail.png)

---

## 目录

1. [项目概览](#1-项目概览)
2. [前端模块依赖](#2-前端模块依赖)
3. [核心数据流](#3-核心数据流)
4. [历史记录命令模式](#4-历史记录命令模式)
5. [技术栈一览](#5-技术栈一览)

---

## 1. 项目概览

| 维度 | 说明 |
|------|------|
| 形态 | 单页应用（SPA），所有交互聚焦在编辑器页面 |
| 前端 | Vue 3.4 + Pinia 2.1 + Vite 5 + Element Plus 2.4 |
| 后端 | 独立的 `ai-backend/` Express 服务，端口 3001，对接 Anthropic / OpenAI 兼容协议 |
| 状态管理 | Pinia + Immer Patches（增量快照） |
| 历史记录 | 命令模式（`BaseCommand` + 13 个子类） + Immer 快照管理器 |
| 组件库 | 通用形状（VText / VButton / Picture / Rect / Circle / Line / Group / VTable / VChart / SVG 星与三角）+ GIS 组件（VMap / VHeatmap / VFlowMap / VAdminMap） |
| 外部能力 | ECharts 5.4（图表 / 地图）、Anthropic Claude / DeepSeek / Qwen / Zhipu（AI 生成大屏） |

**仓库结构（顶层）**

```
visual-drag-demo/
├── src/                # 前端源码
│   ├── main.js         # 应用入口
│   ├── App.vue / router/ / views/Home.vue
│   ├── store/index.js  # Pinia 主 store
│   ├── components/     # 编辑器与面板组件
│   │   └── Editor/     # 画布、Shape、ContextMenu、MarkLine 等
│   ├── custom-component/  # 业务组件库（含 GIS）
│   ├── composables/    # useDragState / useSnapshot
│   └── utils/          # history/、translate.js、calculateComponentPositonAndSize.js 等
├── ai-backend/         # AI 后端（Express）
│   └── server.js       # /api/generate /api/health /api/config
├── docs/architecture/  # 本架构文档
└── package.json / vite.config.js
```

---

## 2. 前端模块依赖

下图展示从应用入口到底层工具的分层依赖关系。

```mermaid
graph LR
    subgraph Entry[入口层]
        MAIN["main.js"]
        APP["App.vue"]
        ROUTER["router/"]
    end

    subgraph View[视图层]
        HOME["views/Home.vue"]
    end

    subgraph EditorCore["编辑器核心 components/Editor/"]
        EIDX["index.vue 画布容器"]
        SHAPE["Shape.vue 拖拽/旋转/控制点"]
        WRAP["ComponentWrapper.vue"]
        AREA["Area.vue 多选区域"]
        MARK["MarkLine.vue 吸附"]
        GRID["Grid.vue 网格"]
        CTX["ContextMenu.vue"]
        ACE["AceEditor.vue"]
        PREV["Preview.vue"]
    end

    subgraph Panels["顶层面板 components/"]
        TB["Toolbar.vue"]
        CL["ComponentList.vue"]
        RTL["RealTimeComponentList.vue"]
        CA["CanvasAttr.vue"]
        AL["AnimationList.vue"]
        EL["EventList.vue"]
        AIG["AIGenerator.vue"]
        MD["Modal.vue"]
    end

    subgraph Store["状态层 store/"]
        PINIA["index.js · useMainStore<br/>Pinia + Immer Patches"]
    end

    subgraph CC["业务组件库 custom-component/"]
        GENERAL["VText / VButton / Picture<br/>RectShape / CircleShape / LineShape<br/>Group / VTable / VChart / svgs/*"]
        GIS["gis/<br/>VMap · VHeatmap<br/>VFlowMap · VAdminMap"]
        COMMON["common/<br/>CommonAttr · Linkage<br/>OnEvent · Request"]
    end

    subgraph Utils["工具层 utils/"]
        HIST["history/<br/>HistoryManager · SnapshotManager<br/>BaseCommand · 13 Commands"]
        CALC["calculateComponentPositonAndSize.js<br/>8 控制点拖拽计算"]
        TRANS["translate.js<br/>旋转矩阵 / 角度转换"]
        SCALE["changeComponentsSizeWithScale.js"]
        EBUS["eventBus.js (mitt)"]
        ANIM["runAnimation.js / animationClassData.js"]
        OTHER["events.js / shortcutKey.js<br/>style.js / attr.js / utils.js<br/>generateID.js / request.js / toast.js<br/>fpsMonitor.js / rafScheduler.js<br/>componentStateManager.js"]
    end

    subgraph Composables["组合式 composables/"]
        UDS["useDragState.js"]
        USS["useSnapshot.js"]
    end

    subgraph Backend["AI 后端 ai-backend/"]
        SRV["server.js · Express :3001<br/>/api/generate · /api/health · /api/config"]
    end

    MAIN --> APP --> ROUTER --> HOME
    HOME --> EIDX
    HOME --> TB & CL & RTL & CA & AL & EL & AIG & MD

    EIDX --> SHAPE & WRAP & AREA & MARK & GRID & CTX & ACE & PREV
    SHAPE --> CALC & TRANS
    SHAPE --> UDS

    Panels --> PINIA
    EditorCore --> PINIA
    PINIA --> HIST

    EIDX --> CC
    CC --> COMMON
    GIS -.echarts.-> CC

    HIST --> USS
    Utils --> EBUS
    EditorCore --> EBUS
    Panels --> EBUS

    AIG -.HTTP.-> SRV

    classDef vue fill:#ecfdf5,stroke:#10b981,stroke-width:1px,color:#065f46
    classDef store fill:#eff6ff,stroke:#2563eb,stroke-width:1px,color:#1e40af
    classDef hist fill:#f5f3ff,stroke:#7c3aed,stroke-width:1px,color:#5b21b6
    classDef back fill:#fff7ed,stroke:#f59e0b,stroke-width:1px,color:#9a3412
    class MAIN,APP,ROUTER,HOME,EIDX,SHAPE,WRAP,AREA,MARK,GRID,CTX,ACE,PREV,TB,CL,RTL,CA,AL,EL,AIG,MD,GENERAL,GIS,COMMON vue
    class PINIA,UDS store
    class HIST,USS hist
    class SRV back
```

**关键文件说明**

| 模块 | 路径 | 职责 |
|------|------|------|
| 入口 | `src/main.js` | 创建 Vue 实例，注册 Pinia / Router / ElementPlus，调用 `registerComponents` |
| 主 Store | `src/store/index.js` | 暴露 `useMainStore`，集中管理画布、组件、撤销栈、剪贴板、菜单等状态 |
| 画布容器 | `src/components/Editor/index.vue` | 监听 `drop`、网格/吸附线、容纳所有 Shape |
| Shape | `src/components/Editor/Shape.vue` | 处理选中、拖拽、旋转、8 控制点缩放 |
| 拖拽计算 | `src/utils/calculateComponentPositonAndSize.js` | 8 个方向控制点对应的尺寸/位置计算 |
| 旋转矩阵 | `src/utils/translate.js` | 旋转后坐标变换、角度转弧度 |
| 历史记录 | `src/utils/history/` | 命令模式 + Immer Patches 双轨制撤销/重做 |
| AI 生成 | `src/components/AIGenerator.vue` ↔ `ai-backend/server.js` | 前端发起 prompt，后端调用 LLM 返回 JSON 配置 |

---

## 3. 核心数据流

项目存在两条主要的数据写入链路：用户拖拽链 与 AI 生成链。两者最终都汇入 `componentData`，由编辑器响应式重渲染。

### 3.1 用户拖拽链（从物料到画布再到撤销栈）

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户
    participant CL as ComponentList.vue
    participant ED as Editor/index.vue
    participant SH as Shape.vue
    participant ST as Pinia Store
    participant HM as HistoryManager
    participant CMD as Command (Add/Move/Resize/Rotate)

    U->>CL: 在物料区按下并拖动
    CL->>ED: dragstart 携带组件 schema
    U->>ED: drop 到画布坐标 (x, y)
    ED->>ST: addComponent(schema, x, y)
    ST->>HM: executeCommand(new AddCommand(...))
    HM->>CMD: execute() · 写入 componentData
    HM-->>ST: undoStack push · redoStack 清空
    ST-->>ED: componentData 响应式更新

    U->>SH: 选中并 mousedown 控制点
    SH->>SH: mousemove 阶段实时更新 style
    Note over SH: 旋转矩阵: translate.js<br/>控制点计算: calculateComponentPositonAndSize.js
    U->>SH: mouseup 结束
    SH->>HM: executeCommand(new MoveCommand/ResizeCommand/RotateCommand)
    HM->>CMD: 同组件 1 秒内合并为同一条命令
    HM-->>ST: undoStack 更新

    U->>SH: Ctrl+Z
    SH->>HM: undo()
    HM->>CMD: undo() 回滚 style
    HM-->>ST: redoStack push
```

### 3.2 AI 生成大屏链（从需求到组件配置）

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户
    participant AIG as AIGenerator.vue
    participant API as ai-backend/server.js<br/>(Express :3001)
    participant LLM as LLM<br/>Anthropic / OpenAI / DeepSeek / Qwen / Zhipu
    participant ST as Pinia Store
    participant ED as Editor

    U->>AIG: 输入需求描述（如"中国地图 + 各省GDP"）
    AIG->>API: POST /api/generate { prompt }
    API->>API: 注入 SYSTEM_PROMPT<br/>（GIS 大屏配置规约）
    API->>LLM: 按 provider 调用 messages.create / chat.completions
    LLM-->>API: 文本响应
    API->>API: 正则提取 [...] · JSON.parse · 数组校验
    API-->>AIG: { success, data: components[] }
    AIG->>ST: 写入 componentData = components
    ST->>ED: 响应式触发渲染
    ED->>ED: v-for Shape · 动态 <component :is="..."> 实例化业务组件
    Note over ED: GIS 组件由 vue-echarts 渲染<br/>VMap / VHeatmap / VFlowMap / VAdminMap
```

**渲染管线一览**

`componentData (ref)` → `Editor/index.vue` 通过 `v-for` → 每个项渲染 `Shape.vue` 包裹层 → 内部使用 `<component :is="...">` 动态加载 `custom-component/` 中的实际业务组件；当 `canvasStyleData.scale` 变化时，`changeComponentsSizeWithScale` 等比缩放所有组件的 width/height/top/left/fontSize。

---

## 4. 历史记录命令模式

历史记录是项目最复杂的子系统之一，采用"命令模式 + Immer Patches"双轨制：

- **命令模式**：每种用户操作都对应一个继承自 `BaseCommand` 的命令类，便于细粒度合并、可读的描述、定向回滚。
- **Immer Patches**：对于不便用具体命令表达的复杂批量变更，由 `SnapshotManager` 生成增量补丁，存入 `SnapshotCommand`。

### 4.1 类图

```mermaid
classDiagram
    class BaseCommand {
        +id
        +timestamp
        +type
        +description
        +execute()*
        +undo()*
        +redo()
        +canMerge(other) boolean
        +merge(other)
        +getInfo()
    }

    class HistoryManager {
        -undoStack
        -redoStack
        -maxSize: 50
        +executeCommand(cmd)
        +recordSnapshot(recipe)
        +recordSnapshotFromRecipe()
        +undo()
        +redo()
        +legacyUndo() / legacyRedo()
        +canUndo / canRedo
        +clear() / trimStack()
        +getHistoryInfo()
    }

    class SnapshotManager {
        +createIncrementalSnapshot()
        +createSnapshotFromRecipe()
        +applySnapshot()
        +createSnapshot() (legacy)
        +applyLegacySnapshot()
    }

    class CompositeCommand {
        -children: BaseCommand[]
        +execute() 顺序
        +undo() 逆序
    }

    class SnapshotCommand {
        -patches
        -inversePatches
        +execute() applyPatches
        +undo() applyPatches(inverse)
    }

    BaseCommand <|-- AddCommand
    BaseCommand <|-- DeleteCommand
    BaseCommand <|-- BatchDeleteCommand
    BaseCommand <|-- MoveCommand
    BaseCommand <|-- ResizeCommand
    BaseCommand <|-- RotateCommand
    BaseCommand <|-- StyleCommand
    BaseCommand <|-- LayerCommand
    BaseCommand <|-- ComposeCommand
    BaseCommand <|-- DecomposeCommand
    BaseCommand <|-- GroupCommand
    BaseCommand <|-- CompositeCommand
    BaseCommand <|-- SnapshotCommand

    HistoryManager o-- BaseCommand : undoStack / redoStack
    HistoryManager ..> SnapshotManager : 生成快照
    SnapshotCommand ..> SnapshotManager : 调用 applyPatches
```

### 4.2 命令清单

| 命令 | 触发场景 | 文件 |
|------|----------|------|
| `AddCommand` | 拖入新组件 | `commands/AddCommand.js` |
| `DeleteCommand` | 删除单个组件（保留原 index 以便恢复） | `commands/DeleteCommand.js` |
| `BatchDeleteCommand` | 多选后批量删除（基于 patches） | `commands/BatchDeleteCommand.js` |
| `MoveCommand` | 拖拽结束后位置变更，1s 内同组件可合并 | `commands/MoveCommand.js` |
| `ResizeCommand` | 8 控制点缩放结束后尺寸变更 | `commands/ResizeCommand.js` |
| `RotateCommand` | 旋转控制点结束后角度变更 | `commands/RotateCommand.js` |
| `StyleCommand` | 属性面板修改样式，1s 内同字段合并 | `commands/StyleCommand.js` |
| `LayerCommand` | 上移/下移/置顶/置底 | `commands/LayerCommand.js` |
| `ComposeCommand` | 多选组件合并为 group | `commands/ComposeCommand.js` |
| `DecomposeCommand` | 拆分 group 还原为子组件 | `commands/DecomposeCommand.js` |
| `GroupCommand` | 旧式组合/拆分双模式（兼容） | `commands/GroupCommand.js` |
| `CompositeCommand` | 命令容器，把多个原子操作打包为一次撤销 | `commands/CompositeCommand.js` |
| `SnapshotCommand` | Immer patches 通用快照 | `commands/SnapshotCommand.js` |

### 4.3 配套基础设施

- `BaseCommand.js` —— 抽象基类，约束 `execute / undo / redo / canMerge / merge / getInfo`。
- `HistoryManager.js` —— 撤销/重做核心；维护双栈，最大 50 条；具备相邻命令合并、`recordSnapshotFromRecipe`、`legacyUndo/legacyRedo`（兼容旧 Snapshot）。
- `SnapshotManager.js` —— Immer 快照：`createIncrementalSnapshot` / `createSnapshotFromRecipe` / `applySnapshot`，以及兼容路径式 `getValueByPath / setValueByPath`。
- `composables/useSnapshot.js` —— 组合式封装，给单组件级别的局部撤销使用，提供 `recordSnapshot / undo / redo / canUndo / canRedo` 等响应式 API。

---

## 5. 技术栈一览

### 5.1 思维导图

```mermaid
mindmap
  root((Visual Drag Demo))
    前端框架
      Vue 3.4
      Vue Router 4.2
      Pinia 2.1
    构建工具
      Vite 5
      @vitejs/plugin-vue 5
      unplugin-auto-import
      unplugin-vue-components
      Sass
    UI 组件
      Element Plus 2.4
      ace-builds 1.12
    可视化
      ECharts 5.4
      vue-echarts 6.6
      html-to-image 1.9
    工具库
      Immer 11
      lodash-es 4.18
      mathjs 10
      mitt 3
      nanoid 5
      debug 4
    AI 后端
      Express
      cors
      dotenv
      @anthropic-ai/sdk
```

### 5.2 依赖清单（来自 package.json）

| 类别 | 依赖 | 版本 | 用途 |
|------|------|------|------|
| 框架 | `vue` | ^3.4.0 | 基础框架 |
| 框架 | `vue-router` | ^4.2.5 | 路由 |
| 框架 | `pinia` | ^2.1.7 | 状态管理 |
| 构建 | `vite` | ^5.0.10 | Dev / Build |
| 构建 | `@vitejs/plugin-vue` | ^5.0.0 | Vue 插件 |
| 构建 | `unplugin-auto-import` | ^0.17.3 | 自动导入 API |
| 构建 | `unplugin-vue-components` | ^0.26.0 | 自动注册组件 |
| 构建 | `sass` | ^1.69.5 | 样式预处理 |
| UI | `element-plus` | ^2.4.4 | UI 组件库（中文 locale） |
| UI | `ace-builds` | ^1.12.3 | 代码预览编辑器 |
| 可视化 | `echarts` | ^5.4.1 | 图表与地图渲染 |
| 可视化 | `vue-echarts` | ^6.6.7 | Vue 包装层 |
| 可视化 | `html-to-image` | ^1.9.0 | 截图导出 |
| 状态/历史 | `immer` | ^11.1.4 | 不可变更新 + patches |
| 工具 | `lodash-es` | ^4.18.1 | 通用工具 |
| 工具 | `mathjs` | ^10.5.3 | 数学计算（旋转/角度） |
| 工具 | `mitt` | ^3.0.1 | 事件总线（`utils/eventBus.js`） |
| 工具 | `nanoid` | ^5.0.4 | 组件 ID 生成 |
| 工具 | `debug` | ^4.4.3 | 调试日志 |
| 后端 | `express` | latest | HTTP 服务器 |
| 后端 | `cors` / `dotenv` | latest | 跨域 / 环境变量 |
| 后端 | `@anthropic-ai/sdk` | latest | Claude SDK（按需动态 import） |

### 5.3 AI 后端接口

| 路径 | 方法 | 功能 |
|------|------|------|
| `/api/generate` | POST | 接收 `{ prompt }`，调用 LLM，返回组件数组 |
| `/api/health` | GET | 健康检查；返回 provider/model/hasApiKey |
| `/api/config` | GET | 当前 provider/model/maxTokens/temperature/baseUrl |

支持的 provider：`anthropic` / `claude` / `openai` / `gpt` / `deepseek` / `qwen` / `zhipu`，通过 `AI_PROVIDER` 环境变量切换；OpenAI 兼容协议会复用同一个 `callOpenAI` 实现。

---

> 文档生成于本仓库 `docs/architecture/`。如需更直观的体验，请打开 [`index.html`](./index.html) 查看交互式架构主图。
