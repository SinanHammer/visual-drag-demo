# NovaCanvas（星核画布）

一个低代码可视化编辑器，通过拖拉拽生成页面，并集成了 AI 辅助生成组件的能力。

## 技术栈

- **前端**：Vue 3 + Vite 5 + Pinia + Element Plus
- **AI 后端**：Express（`ai-backend/`，端口 3001），支持 Anthropic / OpenAI / DeepSeek / Qwen / Zhipu 多家模型供应商
- **质量保障**：Vitest 单元测试 + ESLint + Stylelint + Husky pre-commit + GitHub Actions CI

## 在线 DEMO

- [预览入口（GitHub Pages）](https://sinanhammer.github.io/visual-drag-demo/)，不翻墙可能速度慢。
- 在线 DEMO 为纯静态部署，AI 辅助生成功能不可用；本地使用请参照下文「快速开始」章节启动前后端。

## 功能点

1. 编辑器
1. 自定义组件（文本、图片、矩形、圆形、直线、星形、三角形、按钮、表格、组合等，另含图表、轮播、视频、滚动表格、定时器、GIS 等）
1. AI 辅助生成：自然语言描述生成组件与页面配置，后端校验、限流、XSS 防护
1. 接口请求：通过接口请求组件数据
1. 组件联动
1. 拖拽、吸附、网格线
1. 删除组件、调整图层层级
1. 放大缩小、拖拽旋转
1. 撤消、重做（历史记录）
1. 组件属性设置
1. 预览、保存代码
1. 绑定事件
1. 绑定动画
1. 复制粘贴剪切
1. 多个组件的组合和拆分
1. 锁定组件

> 功能原理与实现细节可参考下面的四篇系列文档。

## 快速开始

### 前端

```bash
npm i
npm run dev
```

### AI 后端（可选）

前端默认可直接使用；如需启用 AI 辅助生成功能，需要启动独立后端：

```bash
cd ai-backend
cp .env.example .env   # 填写 AI_API_KEY 等配置
npm i
npm run dev            # 运行在 http://localhost:3001
```

`.env` 主要配置项：

| 变量 | 说明 | 默认值 |
| --- | --- | --- |
| `AI_PROVIDER` | 供应商：anthropic / openai / deepseek / qwen / zhipu | `anthropic` |
| `AI_MODEL` | 模型名称 | `claude-3-5-sonnet-20241022` |
| `AI_API_KEY` | API Key（必填） | — |
| `AI_BASE_URL` | 自定义端点或代理 | — |
| `PORT` | 服务端口 | `3001` |

### 打包

```bash
npm run build
```

## 质量与 CI

```bash
npm run lint:check        # ESLint 检查
npm run lint:style        # Stylelint 检查
npm run test:unit         # Vitest 单元测试
npm run check:bundle      # 打包体积检查
```

其他冒烟测试脚本（几何、AI 校验、后端加固、持久化、接口重试等）见 `package.json` 的 `scripts`。代码提交由 Husky pre-commit 钩子自动执行 lint 与单测；GitHub Actions CI 在 `main` 分支上运行，并自动部署到 GitHub Pages。

## 文档

* [可视化拖拽组件库一些技术要点原理分析](https://github.com/woai3c/Front-end-articles/issues/19)
* [可视化拖拽组件库一些技术要点原理分析（二）](https://github.com/woai3c/Front-end-articles/issues/20)
* [可视化拖拽组件库一些技术要点原理分析（三）](https://github.com/woai3c/Front-end-articles/issues/21)
* [可视化拖拽组件库一些技术要点原理分析（四）](https://github.com/woai3c/Front-end-articles/issues/33)
* [低代码与大语言模型的探索实践](https://github.com/woai3c/Front-end-articles/issues/45)

## 架构文档

完整的项目架构图与说明位于 [`docs/architecture/`](./docs/architecture/) 目录，包含：

- 交互式主图：[`docs/architecture/index.html`](./docs/architecture/index.html) — 浅色简洁风格，4 Tab 切换查看「模块依赖 / 核心数据流 / 历史记录 / 技术栈」，可在浏览器直接打开。
- Markdown 文档：[`docs/architecture/ARCHITECTURE.md`](./docs/architecture/ARCHITECTURE.md) — 含 4 张 Mermaid 图，可在 GitHub / IDE 中渲染。

![架构概览](./docs/architecture/architecture-thumbnail.png)

## License

MIT
