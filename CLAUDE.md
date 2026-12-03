# CLAUDE.md

本仓库编码助手的唯一权威规则正文是 [agents.md](agents.md)（工程规则体系：编码行为准则、任务分级、L1 工具检查状态、目录规则索引、Git 规范）。请先阅读并遵守它。

补充说明：

- 项目：Vue 3 + Vite 5 + Pinia 低代码可视化拖拽编辑器，含独立 `ai-backend/` Express 服务（端口 3001）。
- 架构以源码为准：`src/store/index.js`、`src/utils/history/`、`src/custom-component/`、`src/components/Editor/`。
- 修改 `src/store/**`、`src/utils/**`、`src/custom-component/**`、`ai-backend/**` 前，按 agents.md 的「重点检查路径（L2）」读取相关源码与测试。
