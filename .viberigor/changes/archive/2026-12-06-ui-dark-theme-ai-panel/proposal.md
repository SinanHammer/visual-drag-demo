# Proposal

## Why

用户反馈：界面"太简陋、不像企业级、没有科技感"，与 Claude Code 这类现代深色工具观感差距大；AI 能力在界面上存在感弱（只是普通弹窗）。现状为默认浅色 element-plus 蓝（#409eff）+ 粗糙暗色模式（#2e2e2e/#000），主题走 CSS 变量但令牌不成体系、组件级硬编码颜色散落。

## Classification

- **Type**: UI/UX 改造（视觉主题重构 + AI 交互面板升级）
- **Level**: L2（C4 跨多组件样式层 / R3 无数据与对外契约变化，AI 生成链路契约不变）

## What Changes

- **深色科技感主题（默认）**：建立三层设计令牌（基础 token → 语义 token → 组件消费），深色为默认主题；深灰面板层级 + 细分隔线 + 单一青色 accent + 等宽字体点缀（坐标/数值/状态标签）；克制的 focus 光晕、细滚动条、统一圆角体系。画布内用户组件渲染不受主题影响。
- **亮色模式同步精修**：保留亮/暗切换（isDarkMode store 与持久化逻辑不变），亮色用同一套令牌重新赋值，不再"只有暗色能看"。
- **element-plus 暗色打通**：迁移到 element-plus 官方 dark css-vars（html.dark 启用），把 el 组件暗色收敛到官方机制，替换现有 `.dark ~ .el-color-picker__panel` 等 hack；在其上用语义 token 覆盖关键变量（primary 色、背景、边框）。
- **AI 面板升级**：AI 生成从弹窗改为右侧滑出式对话面板——消息流（用户/AI 消息）、阶段状态可视化（分析中→生成中→校验中→完成）、结果文本打字机渲染、生成结果预览与插入画布路径保留；Toolbar 入口加 accent 高亮样式。
- **外壳组件样式迁移**：Home 三栏、Toolbar、左右面板、弹窗（Modal）、右键菜单、Shape 选中态/MarkLine、滚动条等编辑器外壳样式接入新令牌；组件级硬编码颜色仅清理本次触及的文件，不做全仓清扫。

## Existing Behavior To Preserve

- 编辑器全部交互：拖拽、属性配置、撤销重做、组合/拆分、动画/事件/联动、锁定/隐藏、复制粘贴、快捷键。
- AI 生成链路契约零变化：POST /api/generate 请求/响应结构、三段校验管线（jsonRepair → validateComponentData → schema 裁剪）、`src/utils/aiGeneration.js` 工具层零改动；`useAIGenerator` composable 属表现层，允许扩展面板状态与消息流（见 design D5）。后端零改动、无 SSE/流式（打字机为前端表现层动画）。
- 画布持久化文档结构与恢复逻辑不变。
- 亮/暗切换入口与 isDarkMode 持久化（localStorage）行为不变。
- 质量基线：单测 ≥134 全绿、lint 0 error、build 通过、smoke 全过。

## Acceptance Criteria

1. 默认打开为深色主题；主题色板、圆角、阴影、字体以 SCSS/CSS 令牌集中定义于 `src/styles/`，本次触及的组件不再新增硬编码颜色；现有 `--main-bg-color` 等旧变量名保留（映射新值），组件消费面不扩大。
2. 亮/暗切换功能正常且两套主题下主要外壳（三栏、Toolbar、属性面板、弹窗、右键菜单）均无视觉破损；文本对比度达 WCAG AA。
3. element-plus 组件（tabs/form/input/select/button/dialog）在两种主题下可读，暗色由官方 dark css-vars 机制驱动；`.dark ~ .el-color-picker__panel` 类 hack 移除且取色器等 body 挂载弹层在暗色下正常。
4. AI 面板：Toolbar 入口打开右侧面板；输入 prompt 后经历"分析中→生成中→校验中"状态可视化；成功后结果打字机渲染并可插入画布（走查验证）；取消/失败路径正常。
5. AI 契约不变：`src/utils/aiGeneration.js` 零改动（git diff 佐证），aiGeneration 相关单测全绿；/api/generate 调用结构与响应处理逻辑无变化。
6. 零功能退化：`npm run test:unit` 全绿（≥134 存量 + 新增）、`npm run lint:check` 0 error（warning 对账）、`npm run build`、`npm run lint:style`、全部 smoke 通过。
7. 浏览器主路径走查通过：拖拽、属性配置、撤销重做、预览、AI 生成、亮暗切换（frontend 专题规则要求）。

## Capabilities

### New Capabilities

- `editor-theme`: 编辑器外壳主题令牌体系——基础/语义令牌分层、深色默认 + 亮色覆盖、element-plus 官方暗色打通、画布内容区不受主题影响的边界契约。

### Modified Capabilities

- `ai-generation`: 交互形态从弹窗改为对话面板（消息流 + 阶段状态 + 打字机渲染）；生成链路、校验管线、后端契约全部不变。

## Impact

- 样式层：src/styles/（global.scss、dark.scss、variable.scss 重构，新增主题令牌文件）。
- 外壳组件：views/Home.vue、components/Toolbar.vue、ComponentList.vue、RealTimeComponentList.vue、CanvasAttr.vue、Modal.vue、Editor/ContextMenu.vue、Editor/Shape.vue（选中态）、Editor/MarkLine.vue 等（以实际触及为准）。
- AI 面板：components/AIGenerator.vue 改造为面板编排 + 新增消息流/状态子组件；AIPreview.vue 预览复用。
- 主题切换：store 中 isDarkMode 挂载点从 .home 扩展到 html.dark（或等价机制），持久化逻辑不变。
- 不影响：store 数据层、history 命令、组件注册、持久化格式、ai-backend、构建分包配置；零新增运行时依赖。
