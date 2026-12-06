# Spec Delta

## Purpose

ai-generation 能力的交互形态升级：AI 生成从弹窗改为右侧对话面板（消息流 + 阶段状态可视化 + 打字机渲染），面板状态与消息列表归入 useAIGenerator composable 表现层；生成链路工具层（src/utils/aiGeneration.js）、三段校验管线与后端契约不变。

## MODIFIED Requirements

### Requirement: 生成进度与加载反馈
系统 SHALL 在 AI 面板中以阶段条可视化生成进度：分析中 → 生成中 → 校验中 → 完成/失败，由现有 stage 与 progress 派生 phase（表现层 computed）。现有 progress 数值行为 MUST 不被破坏；原 loadingText 加载文案由 phase 阶段条承载，不再单独展示。状态标签 SHALL 使用等宽字体与 accent 样式。

#### Scenario: 生成成功的进度时间线
- **WHEN** 用户提交 prompt 且生成成功
- **THEN** 面板依次呈现分析中、生成中、校验中，最终进入完成态，期间消息流出现用户消息与 AI 结果消息

#### Scenario: 生成失败的状态
- **WHEN** 任一环节失败（网络/校验整批拒绝）
- **THEN** 阶段条进入失败态并展示沿用现有错误语义的提示，不进入完成态

### Requirement: 预览与确认入库
预览与确认入库行为保留：普通预览确认入库、详细预览确认期间防重复。详细预览 SHALL 作为面板之上的二级弹窗；确认插入后 MUST 仅关闭预览弹窗，AI 面板保持常驻。消息卡片 SHALL 提供预览与插入画布入口，插入画布行为与现有确认入库一致（入 store + 快照）。

#### Scenario: 普通预览确认入库
- **WHEN** 用户在消息卡片点击插入画布
- **THEN** 组件按现有确认入库逻辑加入画布，面板保持打开

#### Scenario: 详细预览确认期间防重复
- **WHEN** 详细预览确认入库进行中
- **THEN** 防重复行为与现有一致；插入成功后预览弹窗关闭、面板保留

### Requirement: 对话框阶段与重置
弹窗形态改为右侧滑出对话面板：面板开关状态与消息列表 SHALL 归属 useAIGenerator composable（替代 dialogVisible）；重新打开面板 SHALL 保留历史消息，新一轮对话追加消息；"清空" SHALL 只清消息流并回到输入阶段。取消语义：预览阶段取消＝回输入阶段；生成等待中取消＝隐藏面板让请求后台完成，结果仍写入消息流。Toolbar 入口 SHALL 触发面板开/关，入口按钮使用 accent 高亮样式。

#### Scenario: 重新打开保留历史
- **WHEN** 用户完成一次生成后关闭面板再重新打开
- **THEN** 历史消息仍在，可直接继续输入

#### Scenario: 清空只清消息
- **WHEN** 用户点击清空
- **THEN** 消息流清空、回到输入阶段，面板保持打开

#### Scenario: 生成中取消不丢结果
- **WHEN** 用户在生成等待中取消（关闭/收起面板）
- **THEN** 请求后台完成，成功结果仍写入消息流

#### Scenario: 入口开关
- **WHEN** 用户点击 Toolbar AI 入口
- **THEN** 右侧面板滑出/收起，画布布局不被挤压

## ADDED Requirements

### Requirement: 消息流渲染
AI 面板 SHALL 以消息流呈现对话：用户消息（右对齐、accent 弱底色）与 AI 消息（左对齐、面板底色，含结果摘要与操作入口）。AI 结果摘要文本 SHALL 以打字机动画渲染（纯前端表现层）；结果组件数据本身不做逐个动画揭示之外的特效。

#### Scenario: 打字机渲染
- **WHEN** 生成成功后 AI 消息渲染
- **THEN** 摘要文本以打字机动画逐步呈现，动画结束后操作入口（预览/插入）可用

#### Scenario: 消息流可滚动
- **WHEN** 消息数量超出面板可视高度
- **THEN** 消息流可滚动，新消息出现时自动滚到底部

## Unchanged

- 画布上下文构建与 prompt 增强、带重试的生成调用、组件规范化与校验裁剪：行为契约不变；`src/utils/aiGeneration.js` 零改动，相关单测全绿。
- 后端 /api/generate 契约不变，无 SSE/流式。
