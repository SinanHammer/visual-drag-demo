# ai-backend-service Specification

## Purpose

ai-backend Express 服务的请求约束与错误响应契约：对本地代理服务施加请求体、频率与耗时上限，并保证错误响应不外泄内部实现信息（错误原文、栈、密钥），同时保持既有 HTTP 接口字段契约不变。

## Requirements

### Requirement: 请求体大小限制
系统 SHALL 将 /api/generate 的 JSON 请求体限制在 1MB 以内，超限请求 MUST 以 413 状态码拒绝且不进入生成流程。

#### Scenario: 超限请求被拒绝
- **WHEN** 客户端发送 >1MB 的 JSON body 到 /api/generate
- **THEN** 服务返回 413，未调用 LLM

#### Scenario: 正常请求不受影响
- **WHEN** 客户端发送常规大小的合法请求
- **THEN** 请求正常进入生成流程

### Requirement: 速率限制
系统 SHALL 对 /api/generate 按来源 IP 实施固定窗口速率限制（默认每 60 秒 10 次），超限请求 MUST 以 429 响应 `{ success:false, error:<提示文案> }` 且不调用 LLM；窗口过后恢复放行。

#### Scenario: 超限请求返回 429
- **WHEN** 同一 IP 在 60 秒内发起第 11 次 /api/generate 请求
- **THEN** 服务返回 429，error 为人读提示文案，未调用 LLM

#### Scenario: 窗口后恢复
- **WHEN** 被限流的 IP 在窗口过期后再次请求
- **THEN** 请求恢复正常处理

### Requirement: LLM 调用超时
系统 SHALL 对 LLM 调用设置超时上限（默认 60 秒，AI_TIMEOUT_MS 环境变量可覆盖）；超时 MUST 视为该次尝试失败，走既有的重试与错误响应路径。

#### Scenario: LLM 无响应超时失败
- **WHEN** 上游 LLM 服务在超时窗口内未返回
- **THEN** 该次尝试中止并按重试策略处理，最终按错误响应契约返回

### Requirement: 错误响应不外泄内部信息
系统 SHALL 对 /api/generate 的失败响应区分两类：服务自身构造的错误（参数缺失、key 未配置、校验失败、限流）MAY 返回具体中文文案；其余内部错误（网络/SDK/未知异常）MUST 记录服务端日志并返回不含内部 error.message 原文与栈的通用文案。所有响应与日志 MUST NOT 包含 API key。

#### Scenario: 内部错误返回通用文案
- **WHEN** 上游 LLM 不可达导致内部异常
- **THEN** 响应 error 为通用文案，不含 baseUrl、上游错误原文或栈信息；服务端日志记录完整错误

#### Scenario: 自有错误保留具体文案
- **WHEN** 请求缺 prompt 或 key 未配置
- **THEN** 响应返回对应的具体提示文案

#### Scenario: 响应与日志不含密钥
- **WHEN** 任意请求处理完成（含失败路径）
- **THEN** 响应体与日志输出中不含 API key 值
