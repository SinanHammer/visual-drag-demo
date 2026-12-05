# text-sanitization Specification

## Purpose

富文本内容净化：画布组件中由用户/导入/AI 来源的 HTML 内容在渲染与入库前经白名单净化，保证可执行内容（脚本、事件属性、危险协议）不进入 DOM，同时保留正常富文本显示与编辑能力。

## Requirements

### Requirement: 富文本净化渲染
系统 SHALL 在将富文本 HTML（VText 的 propValue 及左侧列表组件图标 HTML）写入 DOM 之前经白名单净化器处理：剥离 `<script>`、事件属性（如 onerror/onload）、`javascript:` 等危险协议；白名单内的标签（b/i/u/span/br/div/img 等）与内联样式 MUST 保留并正常显示。

#### Scenario: script 标签被剥离
- **WHEN** propValue 含 `<script>alert(1)</script>` 的画布数据被加载渲染
- **THEN** 渲染后的 DOM 中不存在 script 元素，脚本不执行

#### Scenario: 事件属性被剥离
- **WHEN** propValue 含 `<img src=x onerror=alert(1)>`
- **THEN** 渲染结果不含 onerror 属性（img 元素本身可保留）

#### Scenario: 危险协议被剥离
- **WHEN** propValue 含 `<a href="javascript:alert(1)">链接</a>`
- **THEN** 渲染结果中该链接的 href 不含 javascript: 协议

#### Scenario: 白名单富文本保留
- **WHEN** propValue 含 `<b>加粗</b>` 与 `<span style="color:red">红字</span>`
- **THEN** 渲染后加粗与红色样式正常显示

### Requirement: 富文本净化写回
系统 SHALL 在富文本编辑写回路径（input/粘贴/blur 将 innerHTML 写入组件数据）上先净化再入库：画布数据（store、快照、localStorage 持久化）中 MUST NOT 出现可执行内容。

#### Scenario: 编辑写回被净化
- **WHEN** 用户在 VText 编辑过程中 DOM 内出现含 onerror 属性的元素并触发写回
- **THEN** 写入 store 的 propValue 不含 onerror 属性

#### Scenario: 存量数据渲染安全
- **WHEN** localStorage 中的存量画布数据含恶意 HTML 并被恢复打开
- **THEN** 渲染时不执行任何脚本（净化发生在渲染入口）
