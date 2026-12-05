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
系统 SHALL 在生成过程中按序展示进度 20（正在调用 AI 服务...）→ 40（AI 正在生成配置...）→ 60（正在校验数据...）→ 75（验证组件配置...）→ 100（生成完成，请确认预览；存在问题时为"生成完成，请处理问题"）；进度条 MUST 在完成后 800ms 复位隐藏，异常时进度状态置为 exception 并弹出"生成失败：<原因>"。

#### Scenario: 生成成功的进度时间线
- **WHEN** 生成与校验全部成功
- **THEN** 进度依次经过 20/40/60/75/100，最终 loadingText 为"生成完成，请确认预览"，800ms 后加载态复位

### Requirement: 预览与确认入库
系统 SHALL 在校验通过后进入预览阶段（stage='preview'），展示按画布宽度等比缩放的组件预览、每个组件的校验状态与错误详情，并提供详细预览弹层；用户确认入库时系统 MUST 逐个将组件 addComponent 到画布末位、recordSnapshot 记录快照、提示"已添加 N 个组件到画布"、清空预览状态并关闭对话框；详细预览确认期间 MUST 置 isConfirming 防重复提交。

#### Scenario: 普通预览确认入库
- **WHEN** 用户在预览阶段点击确认
- **THEN** 全部预览组件按序追加到画布末位、记录一次快照、对话框关闭、预览状态清空

#### Scenario: 详细预览确认期间防重复
- **WHEN** 详细预览确认处理进行中用户再次触发确认
- **THEN** isConfirming=true 阻止重复入库，处理完成后复位

### Requirement: 对话框阶段与重置
系统 SHALL 管理对话框的三种用户路径：打开时重置全部状态回输入阶段；预览阶段取消 MUST 回到输入阶段并清空预览数据，输入阶段取消 MUST 关闭对话框；重新生成 MUST 回到输入阶段并立即以原输入再次发起生成。

#### Scenario: 预览阶段取消
- **WHEN** 用户在预览阶段点击取消
- **THEN** 回到输入阶段，预览组件与校验状态清空，对话框保持打开

#### Scenario: 重新生成
- **WHEN** 用户在预览阶段点击重新生成
- **THEN** 回到输入阶段并以原输入文本立即再次执行生成流程
