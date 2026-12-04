# 范围外问题记录

开发中发现的、不属于当前任务范围的缺陷。交付时经用户同意提交到项目的问题跟踪系统。

| # | 日期 | 问题 | 来源 | 状态 |
|---|---|---|---|---|
| 1 | 2026-12-04 | `src/utils/__tests__/aiGeneration.spec.js` 重试时序测试断言偏弱：`events === ['fetch-1','retry-1','fetch-2']` 在 onRetry 于退避 sleep 之前或之后调用两种情况下都成立，无法锁定规格要求的「sleep 之前」时序。修复：在 advanceTimersByTimeAsync 前先断言 events 已含 retry-1。 | split-ai-generator 阶段 6 代码审查 | 待处理（阶段③） |
| 2 | 2026-12-04 | `src/utils/aiGeneration.js` `normalizeComponent` 就地修改入参且依赖 generateID 副作用，与 utils 纯函数层定位不符。属原样迁移行为，零行为变更约束下不改；阶段③加固时改为不可变写入。 | split-ai-generator 阶段 6 代码审查 | 待处理（阶段③） |
