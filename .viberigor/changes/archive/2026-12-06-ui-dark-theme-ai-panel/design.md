# Design

## Intent

把 visual-drag-demo 的界面从"element-plus 默认后台风"升级为深色科技感编辑器（Claude Code 式的克制、精致、终端感），并把 AI 生成从普通弹窗升级为有存在感的对话面板。范围与验收见 [proposal.md](./proposal.md)。

## Goals / Non-goals / Anti-goals

- **Goals**: 深色默认 + 亮色保留；令牌集中；AI 面板对话化 + 阶段状态可视化；零契约变化、零新依赖。
- **Non-goals**: 后端流式（SSE）、多轮对话上下文、AI 历史持久化、画布内组件样式主题化、全仓硬编码颜色清扫、布局重排（三栏结构保留）、TS 迁移。
- **Anti-goals**: 新增运行时依赖（字体包、UI 库）；大发光渐变堆砌——科技感靠"深底 + 细线 + 单 accent + 等宽点缀"，不靠特效。

## Approaches

1. **深色科技感令牌重构（已选）**：深色默认，三层令牌，element-plus 官方 dark css-vars 打通，外壳组件接入。最贴合目标，改造集中且可控。
2. 亮色精修——被否：科技感上限低，无法满足用户目标。
3. 双主题完整双建——吸收其优点：亮色也用同一套令牌重新赋值（同一结构、两套取值），但不单独为亮色做独立设计。

## Constraints

- 架构约束：AI 三段校验管线与 /api/generate 契约不动（ADR-0003）；画布持久化文档不动（ADR-0002）；不改引入方式。
- frontend 专题：UI 文案中文、SCSS + 全局注入 variable.scss、改动后浏览器走查主路径。
- 零新运行时依赖；字体用系统字体栈（不引外部字体文件）。

## Decisions

### D1 令牌架构（三层）

- **基础 token**（`src/styles/theme.scss` 新增）：原始色板、圆角、阴影、字体栈、动效时长。
- **语义 token**：`--ed-bg-base`（最深底）、`--ed-bg-panel`（面板）、`--ed-bg-elevated`（浮层）、`--ed-border`、`--ed-text-1/2/3`（主/次/弱文本）、`--ed-accent`、`--ed-accent-weak`、`--ed-font-ui`、`--ed-font-mono` 等。
- **兼容层**：现有 `--main-bg-color`、`--text-color` 等旧变量名**保留**，值映射到新语义 token——组件消费面不扩大，存量组件自动换肤。
- 深色值写在 `:root`（默认），亮色值在 `html.theme-light`（或等价类）覆盖。

### D2 色板与质感（我的取值，builder 可微调）

- 深色：底 `#0f1216`（画布外围/最深层）、面板 `#171b21`、浮层 `#1f252d`、边框 `#2a313b`、文本 `#e6e9ed / #9aa4b0 / #5c6672`。
- accent：青色 `#22d3ee`（hover/active 用 `#67e8f9`、`--ed-accent-weak: rgba(34,211,238,.12)`）；成功/警告/危险沿用 element-plus 语义色。
- 亮色：底 `#f3f5f8`、面板 `#ffffff`、边框 `#e2e6ec`、文本 `#1f2733 / #5b6472`、accent 偏深青 `#0e9db8`。
- 质感：1px 细边框替代重阴影（阴影只给浮层）；圆角面板 6px / 弹窗 8px / 控件 4px；细滚动条（6px、hover 变亮）；focus/active 用 accent 描边 + `--ed-accent-weak` 微光晕，克制不炫。
- 字体：`--ed-font-ui` 用系统栈；`--ed-font-mono`（ui-monospace / Cascadia Code / Consolas）用于坐标、尺寸数值、阶段状态标签、AI 面板代码与状态行。

### D3 element-plus 暗色打通

- 引入 `element-plus/theme-chalk/dark/css-vars.css`（静态 css，非新依赖，随包附带），由 `html.dark` 启用。
- 主题切换挂载点：`toggleDarkMode` store action 只改 `isDarkMode` 状态与持久化；由 `Home.vue` 对 `isDarkMode` 的 watch（immediate）统一同步 `documentElement.classList`（dark / theme-light），覆盖首次加载与刷新恢复。`.home` 保留静态类，不再绑定 dark 类（无样式依赖 `.home.dark`）；localStorage 持久化逻辑不变。
- element-plus 实际安装 2.13.6（package.json 声明 ^2.4.4），`dark/css-vars.css` 存在，D3 假设成立；任务按实际安装版本实施。
- 在 html.dark / html.theme-light 下用语义 token 覆盖 el 关键变量（`--el-color-primary`、`--el-bg-color`、`--el-border-color` 等），收敛现有 `.dark ~ .el-color-picker__panel`、`.popper__arrow` 等 body 挂载弹层 hack。
- 存量 dark.scss 中组件级暗色覆盖规则重写为令牌驱动，选择器保持语义等价。

### D4 主题作用边界

- 主题只作用于**编辑器外壳**：三栏容器、Toolbar、面板、弹窗、菜单、辅助线、选中框。
- 画布（#editor 及其内部组件渲染）不做主题化：组件 style 由用户数据驱动，画布底色/网格由 canvasStyleData 控制（Grid 已有 isDarkMode prop，保留现状行为）。

### D5 AI 面板形态与结构

- **形态**：右侧滑出 overlay 面板（宽约 380px），浮于属性面板之上，不挤压三栏布局；打开时属性面板仍可用（面板关闭后恢复）。替换现有 AIGenerator 弹窗入口；Toolbar 入口按钮加 accent 高亮样式。面板开关状态与消息列表归属 useAIGenerator composable（见下），Toolbar 触发 composable 的 open/close（替代现 dialogVisible）。
- **结构**（AIGenerator.vue 保持编排职责，新增子组件）：
  - `AiPanel/PanelHeader.vue`——标题、关闭、清空。
  - `AiPanel/MessageList.vue`——消息流：用户消息（右对齐、accent-weak 底）与 AI 消息（左对齐、面板底）；AI 消息含结果摘要文本与结果卡片。
  - `AiPanel/StatusIndicator.vue`——阶段条：分析中 → 生成中 → 校验中 → 完成/失败；等宽字体 + accent。
  - `AiPanel/InputBar.vue`——输入框 + 生成按钮 + 取消。
- **状态归属与边界（评审裁定）**：
  - `src/utils/aiGeneration.js`（请求、校验管线、重试）**零改动**——验收 5 的"契约不变"指这一层。
  - `useAIGenerator.js` composable 属表现层，**允许扩展**：新增消息数组与面板开关状态（替代 dialogVisible）；新增 phase computed（分析中/生成中/校验中，由现有 stage + progress 映射派生），现有 progress 数值行为不破坏，原 loadingText 文案由 phase 阶段条承载。
  - `openDialog` 在面板形态下不再整体重置：重新打开**保留**历史消息，新一轮追加；"清空"只清消息流并回到输入阶段，不影响其他状态。
- **取消语义（评审裁定）**：不引入 AbortController、不碰 aiGeneration.js——沿用现有语义：preview 阶段取消＝回输入阶段；生成等待中取消＝隐藏面板让请求后台完成，结果仍写入消息流。
- **AIPreview 复用方式（评审裁定）**：作为面板之上的二级弹窗沿用（最小改动）；`confirmInsertDetailed` 不再同时关闭面板（面板常驻，插入后仅关预览弹窗）。
- **阶段状态映射（纯前端，无后端事件）**：发送请求 → 分析中；等待响应 → 生成中；响应返回进入校验管线 → 校验中；管线通过 → 完成；任一段失败 → 失败（沿用 aiGeneration 现有错误态）。
- **打字机渲染**：AI 结果摘要文本完成返回后做打字机动画（纯前端表现层）；组件数据本身不走动画逐个揭示之外的效果，插入画布行为不变。
- 复用：aiGeneration composable 的请求/校验/重试逻辑零改动，面板只消费其状态。

### D6 兼容与回退

- 旧变量名兼容层保证未触及组件不破；本次触及文件内硬编码颜色改为令牌，其余文件的硬编码颜色维持现状（记录清单，不属本任务）。
- 亮色模式必须走查——不能"只有暗色能看"。

## What's Left To Builder

- 具体色值微调（以走查对比度为准）；逐组件样式迁移顺序；MessageList 消息项拆分粒度；打字机动画节奏参数；Grid 暗色 prop 与新令牌的衔接细节；触及组件清单以实际样式排查为准。
