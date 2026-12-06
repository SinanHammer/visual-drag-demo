# Tasks

## 1. 主题令牌与切换机制（主题地基）

- [x] 1.1 令牌文件与兼容层
  - Files: src/styles/theme.scss（新增）、src/styles/global.scss、src/styles/dark.scss、src/styles/variable.scss
  - Steps: 建基础 token（色板/圆角/阴影/字体栈/动效时长）与语义 token（--ed-* 系列），深色值写 `:root` 默认、亮色值挂 html.theme-light；旧变量名（--main-bg-color 等）映射语义 token；main.js 引入 theme.scss（沿用现有全局注入机制）
  - Verify: `npm run lint:style` 通过；`npm run dev` 打开界面整体呈深色（存量组件经旧变量换肤，允许部分组件未精修）
- [x] 1.2 切换机制与 element-plus 官方暗色打通
  - Files: src/main.js、src/store/modules/（isDarkMode 所在模块，以实际为准）、vite 配置或全局样式引入点
  - Steps: 引入 element-plus/theme-chalk/dark/css-vars.css；toggleDarkMode action 内同步 documentElement 类（dark / theme-light），localStorage 逻辑不变；html.dark 下用语义 token 覆盖 --el-color-primary/背景/边框关键变量；移除 dark.scss 中 `.dark ~ .el-color-picker__panel`、`.popper__arrow` hack（行为等价迁移到官方机制 + token 覆盖）
  - Verify: `npm run test:unit` 全绿（toggleDarkMode 相关用例不回归）；浏览器走查：首次打开深色、切换/刷新恢复一致、暗色下取色器面板与下拉正常、画布内容不受切换影响
  - Depends on: 1.1

## 2. 外壳组件换肤迁移（深色默认）

- [x] 2.1 三栏与画布外围
  - Files: src/views/Home.vue（样式段为主）
  - Steps: 三栏容器、折叠按钮、滚动条接入语义 token；清理该文件内硬编码颜色；确认 .center/.left/.right 折叠过渡行为不变
  - Verify: `npm run lint:style` 通过；走查折叠/展开、亮暗切换、亮色无破损
  - Depends on: 1.2
- [x] 2.2 Toolbar 与左右面板
  - Files: src/components/Toolbar.vue、ComponentList.vue、RealTimeComponentList.vue、CanvasAttr.vue
  - Steps: 顶栏、分组标题、组件卡片 hover/选中态、属性面板表单控件接入 token（el 控件由 1.2 变量覆盖为主，组件级样式只调间距/边框/激活态）
  - Verify: lint:style 通过；走查组件拖入、属性编辑、hover/选中态、亮色对照
  - Depends on: 1.2
- [x] 2.3 弹层与画布辅助元素
  - Files: src/components/Modal.vue、Editor/ContextMenu.vue、Editor/Shape.vue（选中框）、Editor/MarkLine.vue、Editor/Area.vue、Grid.vue 衔接检查
  - Steps: 弹窗、右键菜单、选中框/辅助线/框选区改 accent 与面板 token；核对 Grid 的 isDarkMode prop 行为不变；画布内组件渲染不动
  - Verify: lint:style 通过；走查右键菜单、多选框选、对齐线、锁定/选中态、弹窗（动画/事件设置）
  - Depends on: 1.2

## 3. AI 对话面板（形态升级）

- [x] 3.1 composable 状态扩展（TDD）
  - Files: src/composables/useAIGenerator.js、src/composables/__tests__/（对应 spec，以实际为准）
  - Steps: 先写失败测试（消息数组追加、openDialog 保留历史、清空只清消息、phase 由 stage+progress 派生：分析中/生成中/校验中/完成/失败、生成中取消后台完成结果入消息流）→ 实现面板开关状态（替代 dialogVisible 语义）、消息列表、phase computed → 测试转绿；src/utils/aiGeneration.js 零改动
  - Verify: `npx vitest run` 相关 spec 全绿；全量 test:unit 无回归；git diff 确认 utils/aiGeneration.js 无变更
  - Depends on: 无
- [x] 3.2 面板子组件与编排接线
  - Files: src/components/AIGenerator.vue、src/components/AiPanel/（PanelHeader/MessageList/StatusIndicator/InputBar 新增）、src/components/AIPreview.vue
  - Steps: 面板容器（右侧滑出 overlay，约 380px）+ 四个子组件按 design D5 实现；消息卡片操作入口接 showDetailedPreview/confirmInsertDetailed（插入后仅关预览弹窗、面板常驻）；打字机渲染摘要文本；新消息自动滚底
  - Verify: 组件文件行数与职责符合 design（编排 <300 行）；lint:check 0 error / warning 对账；单测全绿
  - Depends on: 3.1
- [x] 3.3 Toolbar 入口与弹窗移除
  - Files: src/components/Toolbar.vue
  - Steps: AI 入口按钮改触发面板开关并加 accent 高亮样式；移除旧弹窗触发路径（对话框形态由面板替代）
  - Verify: 走查入口开/关、重复点击不产生双面板；全量单测无回归
  - Depends on: 3.2、2.2

## 4. 集成验证与走查

- [x] 4.1 全量验证
  - Steps: `npm run test:unit`（≥134 存量 + 3.1 新增全绿）→ `npm run lint:check`（0 error，warning 对账）→ `npm run lint:style` → `npm run build` → 全部 smoke
  - Verify: 命令结果记录入 verification.md；warning 数变化逐项对账
  - Depends on: 1-3 全部
- [x] 4.2 浏览器主路径走查（亮暗双主题）
  - Steps: 深色与亮色各走一遍：拖拽、属性配置、撤销重做、组合/锁定/隐藏、预览、AI 生成（成功/失败/取消/重开保留历史/清空）、亮暗切换与刷新恢复；对照 proposal 验收 1-7 与两份 delta spec 场景逐条核对
  - Verify: 走查记录入 verification.md；不符项修复后复走
  - Depends on: 4.1
