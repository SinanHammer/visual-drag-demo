# ai-generation Specification

## Purpose

AI 辅助生成链路：用户在对话框输入需求后，系统构建画布上下文、调用 AI 服务生成组件配置，经规范化与校验后进入预览，用户确认后批量入库画布。

## Requirements

### Requirement: 画布上下文构建与 prompt 增强
系统 SHALL 在发起生成前根据当前画布尺寸、已有组件数量、可用空间占比（面积法估算，保留 1 位小数）和是否已存在地图组件（VMap/VHeatmap/VFlowMap/VAdminMap）构建上下文，并 MUST 将用户输入与画布约束信息（尺寸、组件数、可用空间、布局要求、GIS 组件指引）合并为增强 prompt。

#### Scenario: 空画布的上下文
- **WHEN** 画布无任何组件时发起生成
- **THEN** 上下文包含 existingCount=0、可用空间约 100%、hasMapComponent=false，增强 prompt 不含"避免与地图重叠"约束行

#### Scenario: 已有地图组件
- **WHEN** 画布已存在 VMap、VHeatmap、VFlowMap 或 VAdminMap 组件时发起生成
- **THEN** 增强 prompt 包含"当前已有地图组件，新组件应避免与地图重叠"约束行

### Requirement: 带重试的生成调用
系统 SHALL 调用 POST /api/generate（body 含增强 prompt），失败时 MUST 按指数退避（1s、2s）最多重试 2 次，共 3 次尝试；重试发生时 MUST 更新重试计数与"第 N 次重试..."加载文案（在退避等待之前）；每次尝试前检查响应 ok 与 result.success，数据为空或非数组 MUST 视为失败；全部失败后 MUST 抛出最后一次的错误。

#### Scenario: 首次成功不重试
- **WHEN** /api/generate 返回 success=true 且 data 为非空数组
- **THEN** 仅发起 1 次请求，不更新重试计数与重试文案

#### Scenario: 第 2 次尝试成功
- **WHEN** 首次请求失败、第 2 次成功
- **THEN** 重试计数变为 1、显示"第 1 次重试..."、等待约 1s 后再请求，最终返回成功数据

#### Scenario: 3 次全部失败
- **WHEN** 3 次尝试均失败（如后端不可达）
- **THEN** 抛出最后一次的错误对象，供上层展示"生成失败：..."错误提示

### Requirement: 组件规范化与校验裁剪
系统 SHALL 对 AI 返回的每个组件执行规范化（重新生成 id；animations 默认 [];events 归一为对象;groupStyle 默认 {};isLock 默认 false;isHide 置 false;collapseName 默认 'style';linkage 为空时填默认结构;style 补 rotate=0、opacity=1 且保留原字段），随后 MUST 按顺序校验：validateComponent 失败的组件直接跳过；通过的组件经 validateAndClamp 裁剪到画布范围；再对存活组件执行 validateComponentsAgainstExisting（minSpacing=20）。全部组件被跳过时 MUST 抛错"所有生成的组件均校验失败"；存在带问题组件时 MUST 提示"N 个组件存在问题，已在预览中标记"并照常进入预览。

#### Scenario: 单个组件校验失败被跳过
- **WHEN** AI 返回的某组件 validateComponent 不通过
- **THEN** 该组件不进入预览，其余组件照常处理；console 记录校验失败详情

#### Scenario: 全部组件校验失败
- **WHEN** AI 返回的所有组件都未通过 validateComponent
- **THEN** 抛出"所有生成的组件均校验失败"错误，不进入预览阶段

#### Scenario: 组件与现有组件间距不足
- **WHEN** 存活组件与画布已有组件间距小于 20px
- **THEN** 该组件在预览中被标记 isValid=false 并给出错误详情，仍进入预览阶段

### Requirement: 生成进度与加载反馈
系统 SHALL 在 AI 面板中以阶段条可视化生成进度：分析中 → 生成中 → 校验中 → 完成/失败，由现有 stage 与 progress 派生 phase（表现层 computed）。现有 progress 数值行为 MUST 不被破坏（20/40/60/75/100，完成后 800ms 复位隐藏，异常时进度状态置为 exception 并弹出"生成失败：<原因>"）；原 loadingText 加载文案由 phase 阶段条承载，不再单独展示。状态标签 SHALL 使用等宽字体与 accent 样式。

#### Scenario: 生成成功的进度时间线
- **WHEN** 用户提交 prompt 且生成成功
- **THEN** 面板依次呈现分析中、生成中、校验中，最终进入完成态，期间消息流出现用户消息与 AI 结果消息；progress 依次经过 20/40/60/75/100，800ms 后加载态复位

#### Scenario: 生成失败的状态
- **WHEN** 任一环节失败（网络/校验整批拒绝）
- **THEN** 阶段条进入失败态并展示沿用现有错误语义的提示，不进入完成态

### Requirement: 预览与确认入库
系统 SHALL 在校验通过后进入预览阶段（stage='preview'），展示按画布宽度等比缩放的组件预览、每个组件的校验状态与错误详情，并提供详细预览弹层；详细预览 SHALL 作为面板之上的二级弹窗。消息卡片 SHALL 提供预览与插入画布入口，插入画布行为与现有确认入库一致；确认入库时系统 MUST 逐个将组件 addComponent 到画布末位、recordSnapshot 记录快照、提示"已添加 N 个组件到画布"、清空预览状态并仅关闭预览弹窗，AI 面板保持常驻；详细预览确认期间 MUST 置 isConfirming 防重复提交。

#### Scenario: 普通预览确认入库
- **WHEN** 用户在消息卡片点击插入画布
- **THEN** 组件按现有确认入库逻辑加入画布，预览组件按序追加到画布末位、记录一次快照、预览状态清空，面板保持打开

#### Scenario: 详细预览确认期间防重复
- **WHEN** 详细预览确认入库进行中
- **THEN** isConfirming=true 阻止重复入库，处理完成后复位；插入成功后预览弹窗关闭、面板保留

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

#### Scenario: 预览阶段取消
- **WHEN** 用户在预览阶段点击取消
- **THEN** 回到输入阶段，预览组件与校验状态清空，面板保持打开

### Requirement: 消息流渲染
AI 面板 SHALL 以消息流呈现对话：用户消息（右对齐、accent 弱底色）与 AI 消息（左对齐、面板底色，含结果摘要与操作入口）。AI 结果摘要文本 SHALL 以打字机动画渲染（纯前端表现层）；结果组件数据本身不做逐个动画揭示之外的特效。

#### Scenario: 打字机渲染
- **WHEN** 生成成功后 AI 消息渲染
- **THEN** 摘要文本以打字机动画逐步呈现，动画结束后操作入口（预览/插入）可用

#### Scenario: 消息流可滚动
- **WHEN** 消息数量超出面板可视高度
- **THEN** 消息流可滚动，新消息出现时自动滚到底部
