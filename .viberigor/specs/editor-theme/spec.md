# editor-theme Specification

## Purpose

编辑器外壳的主题令牌体系：建立集中式基础/语义令牌层，深色科技感为默认主题、亮色同步精修，element-plus 暗色由官方 dark css-vars 机制驱动，并划定"主题只作用于编辑器外壳、画布内容不受影响"的边界。

## Requirements

### Requirement: 主题令牌体系
系统 SHALL 在 `src/styles/` 集中定义主题令牌（基础 token：色板/圆角/阴影/字体栈/动效时长；语义 token：背景层级、边框、文本层级、accent、字体用途），现有旧变量名（`--main-bg-color`、`--text-color` 等）SHALL 保留并映射到语义 token。本次触及的组件样式 SHALL 消费语义 token，不新增硬编码颜色。

#### Scenario: 旧变量自动换肤
- **WHEN** 未被本次触及的存量组件读取 `--main-bg-color` 等旧变量
- **THEN** 取到映射后的新语义 token 值，外观随主题更新，无需改动该组件

#### Scenario: 令牌集中定义
- **WHEN** 检查主题色板、圆角、阴影、字体栈的定义位置
- **THEN** 全部集中于 `src/styles/` 的令牌文件，本次触及组件的 scoped 样式中无新增硬编码颜色

### Requirement: 默认深色与亮色切换
系统 SHALL 以深色为默认主题；亮色通过同一套语义 token 的另一组取值实现。亮/暗切换 SHALL 沿用 isDarkMode store 状态与 localStorage 持久化，切换时 SHALL 由 `Home.vue` 对 `isDarkMode` 的 watch 统一在 `documentElement` 上维护主题类（dark / theme-light），首次加载与刷新恢复同样生效；`.home` 保留静态类，不再绑定 dark 类。

#### Scenario: 首次打开为深色
- **WHEN** 清空 localStorage 后首次打开编辑器
- **THEN** 编辑器外壳呈深色主题

#### Scenario: 切换与恢复
- **WHEN** 用户切换亮/暗并刷新页面
- **THEN** 主题恢复为刷新前的选择，html 主题类（dark / theme-light）与持久化的 isDarkMode 状态一致

#### Scenario: 亮色模式完整可用
- **WHEN** 切换到亮色模式并走查主要外壳（三栏、Toolbar、属性面板、弹窗、右键菜单）
- **THEN** 无视觉破损，文本对比度达 WCAG AA

### Requirement: element-plus 暗色打通
系统 SHALL 引入 element-plus 官方 dark css-vars（随包静态资源，非新依赖）并由 html.dark 启用；关键 el 变量（`--el-color-primary`、背景、边框）SHALL 覆盖为语义 token 值。body 挂载弹层（取色器面板、下拉）在暗色下 MUST 正常，现有 `.dark ~ .el-color-picker__panel`、`.popper__arrow` 类 hack MUST 移除且行为等价。

#### Scenario: 弹层暗色正常
- **WHEN** 暗色模式下打开颜色选择器面板与下拉
- **THEN** 弹层背景、文字、边框为暗色令牌，无浅色残留或黑块

#### Scenario: hack 移除无回归
- **WHEN** 全仓检索 `.dark ~ .el-color-picker__panel`、`.popper__arrow` 暗色覆盖
- **THEN** 原规则已删除，对应弹层行为经走查确认正常

### Requirement: 主题作用边界
主题 SHALL 只作用于编辑器外壳（三栏容器、Toolbar、左右面板、弹窗、右键菜单、辅助线、选中框）。画布（#editor 及内部组件渲染）MUST NOT 被主题化：组件样式由用户数据驱动，画布底色/网格由 canvasStyleData 与 Grid 既有行为控制。

#### Scenario: 画布内容不受切换影响
- **WHEN** 画布上放置深浅底色的组件后切换亮/暗主题
- **THEN** 组件自身渲染与画布内容呈现不变，仅外壳观感变化

### Requirement: 科技感视觉基线
深色主题 SHALL 达到以下视觉基线：深灰面板层级（底/面板/浮层三级）、1px 细边框替代重阴影（阴影仅浮层）、单一 accent（青色系）用于激活态/选中框/focus、坐标与数值等场景使用等宽字体、统一圆角体系（面板/弹窗/控件）、细滚动条。MUST NOT 引入运行时新依赖或外部字体文件。

#### Scenario: 依赖零新增
- **WHEN** 对比变更前后 package.json dependencies
- **THEN** 无新增运行时依赖

#### Scenario: 视觉基线走查
- **WHEN** 浏览器走查深色主题下的主要外壳
- **THEN** 面板层级清晰、accent 统一、等宽字体出现在坐标/数值/状态处，无重阴影堆砌
