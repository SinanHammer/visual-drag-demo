---
name: visual-drag-demo-architecture-diagram
overview: 为 visual-drag-demo（Vue3 低代码可视化拖拽编辑器）设计并产出架构图：HTML 主图（交互式）+ Markdown 文档（含 Mermaid）+ PNG 缩略图，覆盖前端模块依赖、核心数据流、历史记录命令模式、技术栈一览，浅色简洁风格。
design:
  architecture:
    framework: html
  styleKeywords:
    - 浅色简洁
    - 文档风
    - 分层卡片
    - 柔和阴影
    - 克制留白
    - 打印友好
  fontSystem:
    fontFamily: PingFang SC
    heading:
      size: 20px
      weight: 600
    subheading:
      size: 14px
      weight: 600
    body:
      size: 13px
      weight: 400
  colorSystem:
    primary:
      - "#42b883"
      - "#2563eb"
      - "#7c3aed"
      - "#f59e0b"
    background:
      - "#ffffff"
      - "#f9fafb"
      - "#f3f4f6"
    text:
      - "#1f2937"
      - "#6b7280"
      - "#9ca3af"
    functional:
      - "#e5e7eb"
      - "#cbd5e1"
      - "#10b981"
      - "#ef4444"
todos:
  - id: verify-modules
    content: 使用 [subagent:code-explorer] 精确列出 src/utils/history/commands/ 与 src/custom-component/gis/ 完整文件清单及职责
    status: completed
  - id: create-arch-md
    content: 新建 docs/architecture/ARCHITECTURE.md，编写 5 节内容并嵌入 4 张 Mermaid 图（模块依赖/拖拽时序/AI 时序/命令模式类图）
    status: completed
    dependencies:
      - verify-modules
  - id: create-arch-html
    content: 新建 docs/architecture/index.html，实现 4 Tab 浅色主图，含模块卡片连线、Mermaid CDN 嵌入、打印样式与降级
    status: completed
    dependencies:
      - verify-modules
  - id: gen-thumbnail
    content: 使用 [skill:多模态内容生成] 生成 docs/architecture/architecture-thumbnail.png 浅色分层缩略图
    status: completed
  - id: update-readme
    content: 在根 README.md 末尾追加"架构文档"章节，链接 HTML/Markdown/PNG 三份产物
    status: completed
    dependencies:
      - create-arch-md
      - create-arch-html
      - gen-thumbnail
  - id: preview-verify
    content: 本地预览 HTML 主图与 Markdown 渲染效果，校验链接、Mermaid 渲染、打印布局与图片显示
    status: completed
    dependencies:
      - update-readme
---

## 产品概述

为当前可视化拖拽编辑器（Vue 3 低代码平台 + AI 大屏生成后端）设计并产出一套完整的项目架构文档，包含交互式 HTML 主图、Markdown + Mermaid 文档、以及一张 PNG 缩略图，便于在浏览器、IDE、GitHub 与 README 中分别呈现。

## 核心功能

- **HTML 架构主图**：白底简洁风格，单页自包含，集中呈现前端模块依赖、核心数据流、历史记录命令模式、技术栈一览四大主题，支持点击/悬停的轻量交互（高亮关联模块、切换主题 Tab）。
- **Markdown 架构文档**：用 Mermaid 代码块绘制 4 张图（前端模块依赖图、核心数据流时序图、历史记录命令模式类图、技术栈思维导图），并用文字说明各模块职责与关键文件路径。
- **PNG 缩略图**：浅色简洁分层视觉，作为 README 引用的概览图。
- **README 入口**：在根 README 末尾追加"架构文档"章节，分别链接 HTML、Markdown、PNG。

## 内容范围

1. 前端模块依赖：`src/main.js` → Pinia Store / Router / Editor 组件 / 顶层组件 / 自定义组件库 / 工具层之间的引用关系。
2. 核心数据流：拖拽落点入画布、Shape 拖动/旋转更新 style、AI 生成回填 componentData、Editor 响应式渲染。
3. 历史记录命令模式：BaseCommand / HistoryManager / SnapshotManager / 14 个 Command 子类 / immer patches 的协作。
4. 技术栈一览：Vue 3.4、Pinia 2.1、Vite 5、Element Plus 2.4、ECharts 5.4、immer 11、mitt、nanoid、Express、@anthropic-ai/sdk 等及版本。

## 视觉效果

- 白底 #ffffff，文字深灰 #1f2937，模块块用柔和边框 + 极轻阴影。
- 强调色：Vue 绿 #42b883（前端核心）、蓝 #2563eb（数据流）、紫 #7c3aed（历史记录）、橙 #f59e0b（AI 后端）。
- 字体使用系统 sans-serif（PingFang SC / Helvetica Neue），保证打印清晰。
- 适合在浅色 IDE / 文档 / 打印场景使用，不使用深色背景与霓虹特效。

## 技术方案

### 技术选型

- **HTML 主图**：纯静态 HTML + CSS Grid/Flex 布局 + 少量原生 JS（Tab 切换、模块高亮）。Mermaid 通过 jsDelivr CDN 引入用于绘制数据流时序图与命令模式类图（保留 fallback 文案，无网络时仍可看到 SVG/HTML 块结构）。
- **Markdown 文档**：标准 Markdown +  ````mermaid` 代码块，GitHub/IDE 原生渲染。
- **PNG 缩略图**：使用多模态内容生成能力（image_gen，文生图）生成浅色简洁分层架构图，1600x900 横版。
- **不引入额外构建依赖**：所有产物为静态文件，不修改 `vite.config.js` / `package.json`。

### 实施策略

1. **新建独立目录 `docs/architecture/`**，与现有 `docs/` 下的技术文档并列，避免污染源码。
2. **HTML 主图采用"四 Tab 一总览"结构**：顶部 Tab 切换 [前端模块依赖 / 核心数据流 / 历史记录 / 技术栈]，每个 Tab 内用纯 HTML/CSS 绘制方块图（不依赖外部库），数据流与命令模式额外内嵌 Mermaid 图增强表达。
3. **Markdown 文档与 HTML 共享同一组数据描述**，确保两份产物内容一致：每个主题一节，先文字说明再 Mermaid 图。
4. **PNG 缩略图描述与主图视觉风格保持一致**：浅色背景、四层分块（用户交互层 / Vue 编辑器层 / 状态与历史层 / AI 后端层）。
5. **README 章节追加** 三个产物的相对路径链接 + 一句话说明。

### 实施要点

- **基于已确认事实**：所有模块/文件路径均来自 readonly 探查（见 relative_history），不杜撰；如 `src/utils/history/commands/` 下 14 个命令、`src/store/index.js` 使用 immer patches、`ai-backend/server.js` 暴露 3 个端点。
- **HTML 离线可用**：Mermaid CDN 失败时，相应区块需有静态 SVG 或文字版作为降级；CSS 内联，避免外部样式表。
- **轻量交互**：仅使用原生 `addEventListener`，单文件 < 60KB，不引入 Vue/React。
- **打印友好**：`@media print` 中隐藏 Tab 控件，全部主题展开为长页。
- **零副作用**：本任务不修改 `src/`、`ai-backend/`、构建配置；仅新增 `docs/architecture/` 与追加 README 末尾。
- **路径准确性**：架构图中标注的文件路径全部使用项目相对路径（如 `src/utils/history/HistoryManager.js`），方便读者跳转。

### 架构设计

#### 文档产物关系

```
README.md (根)
  └── 链接 → docs/architecture/
              ├── index.html              ← 主图（交互式）
              ├── ARCHITECTURE.md         ← 文字 + Mermaid
              └── architecture-thumbnail.png  ← 缩略图
```

#### HTML 主图内部结构

```
<header>  项目名 + 简介 + 视觉图例
<nav>     Tab: 模块依赖 | 数据流 | 历史记录 | 技术栈
<main>
  <section id="modules">      纯 HTML/CSS 模块依赖图（4 列分层）
  <section id="dataflow">     Mermaid sequenceDiagram + 文字说明
  <section id="history">      Mermaid classDiagram + 14 命令清单
  <section id="techstack">    分组卡片（前端/构建/UI/工具/后端），含版本徽章
<footer>  生成时间 + 仓库链接
```

### 目录结构

```
visual-drag-demo/
├── README.md                                # [MODIFY] 末尾追加"架构文档"章节，链接三份产物
└── docs/
    └── architecture/                        # [NEW] 架构文档目录
        ├── index.html                       # [NEW] 交互式架构主图。白底浅色风格，含 Tab 切换、模块高亮、打印样式；4 个主题区：前端模块依赖（基于 src/ 真实目录绘制方块图）、核心数据流（用户拖拽 + AI 生成两条主链）、历史记录命令模式（BaseCommand/HistoryManager/14 个 Commands 类图）、技术栈一览（带版本号徽章）。Mermaid 通过 jsDelivr CDN 加载，失败时显示静态降级内容
        ├── ARCHITECTURE.md                  # [NEW] Markdown 架构说明文档。包含 5 节：项目概览、前端模块依赖（Mermaid graph LR）、核心数据流（Mermaid sequenceDiagram，分拖拽流与 AI 生成流两个时序）、历史记录命令模式（Mermaid classDiagram + 命令清单表）、技术栈（按依赖类型分组的表格 + Mermaid mindmap）；每节附核心文件路径
        └── architecture-thumbnail.png       # [NEW] 缩略图（1600x900 横版）。使用 image_gen 文生图生成，浅色简洁分层架构插画风格，四层（前端 UI / 编辑器核心 / 状态历史 / AI 后端）+ 数据流箭头，无文字依赖（用图标表达）
```

### 关键内容要点（不输出代码）

**前端模块依赖图分层**：

- 入口层：`main.js` → `App.vue` → `router/`
- 视图层：`views/Home.vue` → `components/Editor/index.vue`
- 编辑器组件：`Editor/{Shape, ComponentWrapper, Area, MarkLine, Grid, ContextMenu, AceEditor, Preview}.vue`
- 顶层面板：`components/{Toolbar, ComponentList, RealTimeComponentList, CanvasAttr, AnimationList, EventList, AIGenerator, Modal}.vue`
- 状态层：`store/index.js`（Pinia + immer patches）
- 业务组件库：`custom-component/{VText, VButton, Picture, RectShape, CircleShape, LineShape, Group, VTable, VChart, gis/*}`
- 工具层：`utils/{history/, calculateComponentPositonAndSize.js, translate.js, changeComponentsSizeWithScale.js, eventBus.js, runAnimation.js, ...}`
- 组合式：`composables/{useDragState, useSnapshot}.js`
- 后端：`ai-backend/server.js`（Express :3001）

**核心数据流双链**：

1. 拖拽链：`ComponentList`（dragstart）→ `Editor/index.vue`（drop）→ `store.addComponent` → 创建 `AddCommand` → `HistoryManager.execute` → `undoStack` push → `componentData` 响应式更新 → `Shape` 重新渲染
2. AI 生成链：`AIGenerator.vue` → POST `/api/generate` → `ai-backend/server.js` → Anthropic/OpenAI → JSON 解析 → 返回组件数组 → `store.componentData = components` → Editor 重渲染

**命令模式 14 个命令**（来自 `utils/history/commands/`）：Add / Delete / Move / Resize / Rotate / Style / Group / Ungroup / Cut / Paste / Lock / UpDown / Snapshot 等，全部继承 `BaseCommand`，由 `HistoryManager` 统一调度，复杂批量操作走 `SnapshotManager`。

## 设计风格

采用浅色简洁文档风格，参考 Stripe Docs / Vercel Docs / Linear Changelog 的视觉语言：白底、克制留白、柔和分割线、淡彩色块强调模块归属。整体追求"打开即懂、可打印、可分享"。

## 页面规划（HTML 单页 4 Tab）

1. **顶部导航**：左侧项目名"Visual Drag Demo · 架构文档"，右侧 GitHub 图标链接 + 主题图例（4 色圆点 + 标签）。
2. **Tab 区**：4 个 Tab 居中排布，当前激活项使用强调色下划线。Tab 内容懒切换，平滑过渡 200ms。
3. **模块依赖区块**：左右两栏，左侧"前端"分 6 层垂直排布（入口 → 视图 → 编辑器 → 面板/Store → 自定义组件 → 工具），右侧"AI 后端"独立卡片；模块间用 1px 浅灰箭头连接，hover 模块时关联路径高亮。
4. **数据流区块**：上半部 Mermaid 时序图（拖拽流），下半部 Mermaid 时序图（AI 生成流），两图之间夹一段简短文字解释。
5. **历史记录区块**：左侧 Mermaid 类图（BaseCommand → HistoryManager → 14 子类），右侧命令清单表（命令名 / 触发场景 / 对应文件）。
6. **技术栈区块**：5 张分组卡片（Vue 生态 / 构建 / UI / 工具库 / AI 后端），每张卡片网格排布依赖徽章（名称 + 版本号小标签）。

## 区块设计要点

- **顶部导航**：高度 56px，下边框 1px #e5e7eb，标题 18px Semibold，图例小圆点直径 8px。
- **Tab 控件**：横排 4 项，间距 32px，激活态下划线 2px Vue 绿，hover 态文字加深。
- **模块卡片**：圆角 8px，边框 #e5e7eb，内边距 12px，标题 14px Semibold + 路径 12px Mono 灰色，左侧 3px 强调色竖条标识所属层。
- **连线**：使用 SVG `<path>` 绘制贝塞尔曲线，stroke 1px #cbd5e1，箭头末端 4x4 三角；hover 时变 #2563eb。
- **Mermaid 图容器**：白底，边框 #e5e7eb，圆角 8px，内边距 16px，最大宽度 100%。
- **技术栈徽章**：胶囊形 padding 4px 10px，浅灰底 #f3f4f6，名称 #1f2937 + 版本 #6b7280。
- **底部**：生成时间 12px 灰字 + 仓库链接，居中 32px 高。

## Agent Extensions

### Skill

- **多模态内容生成**
- 用途：使用文生图能力生成 `docs/architecture/architecture-thumbnail.png` 缩略图
- 预期产出：1600x900 横版浅色简洁分层架构插画，四层结构（前端 UI / 编辑器核心 / 状态历史 / AI 后端）配以箭头连线，与 HTML 主图视觉风格一致，可作为 README 概览图

### SubAgent

- **code-explorer**
- 用途：在生成 HTML/Markdown 时再次确认 `src/utils/history/commands/` 下 14 个命令文件名、`src/custom-component/gis/` 下 GIS 子组件清单、`src/composables/` 完整列表，避免架构图遗漏或路径错误
- 预期产出：返回精确文件清单与每个命令类的简短职责说明，用于填充命令模式区块的清单表