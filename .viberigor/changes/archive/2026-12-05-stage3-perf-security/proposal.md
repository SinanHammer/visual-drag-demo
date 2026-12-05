# Proposal

## Why

三阶段工程化改造的最后一步：主 chunk 1028.86 kB（gzip 340.61 kB）远超 <300kB 验收目标；审计确认 VText 的 v-html 渲染链路可执行任意 HTML（CRITICAL）；ai-backend 无请求体限制、无速率限制、无超时，且 API key 已随 ai-backend/.env 进入 GitHub 历史并推送到 origin/main。前两阶段（保护网、架构重构）已交付，质量基线（128 单测、lint 0 error）可支撑安全重构。

## Classification

- **Type**: performance + security（重构为主，含 1 处 CRITICAL 安全修复）
- **Level**: L2（C4 R3——涉及构建配置、安全修复、后端加固与 2 项遗留清理，互相独立可串行；不涉数据迁移与外部系统）

## What Changes

- **分包**：vite.config.js 增加 manualChunks（element-plus、vue 系、echarts、ace 各独立 chunk）；不改引入方式（main.js 全量 app.use 保持）。资源加载时序可变，用户可感知行为零变化。
- **体积门禁**：新增 chunk 体积检查脚本（主 chunk 未压缩原始体积 ≥300kB 时 fail），接入本地命令与 GitHub Actions CI。
- **XSS 修复（CRITICAL）**：引入 DOMPurify（唯一新增运行时依赖），对 VText 渲染与写回两处 propValue 净化；富文本功能保留（白名单标签/属性放行）。
- **ComponentList 图标**：v-html 渲染静态 svgIcons/iconfont（低危）改为无 v-html 的渲染方式或经净化，消除 vue/no-v-html warning。
- **ai-backend 加固**（本地工具级，不加新依赖）：express.json body 限制（1MB，超限 413）；手写简单速率限制（同 IP，超限 429）；LLM 请求超时上限；错误响应不回传内部 error.message 原文（记日志但不外泄）；核对 key 不出现在日志。
- **密钥文件出库**：`git rm --cached ai-backend/.env` + .gitignore 增加 `ai-backend/.env`；提供不含真实 key 的 `ai-backend/.env.example`。不重写 git 历史（key 已在 origin/main，轮换 key 是用户本人待办，不在本任务内）。
- **遗留清理（issues.md #1 #2）**：aiGeneration.spec 重试时序断言加强（advanceTimers 前先断言 retry-1 已发生）；normalizeComponent 改为不可变写入（新对象返回，不再就地修改入参）。

## Existing Behavior To Preserve

- 编辑器全部交互行为：拖拽、属性配置、撤销重做、组合/拆分、动画/事件/联动、锁定/隐藏、复制粘贴（基线见 .viberigor/artifacts/project/context/baseline.md）。
- VText 富文本：双击编辑、contenteditable 编辑、粘贴转纯文本、blur 写回——HTML 白名单内的标签与内联样式效果不变。
- AI 生成链路对外契约：POST /api/generate 请求 `{ prompt }`、成功 `{ success: true, data: Component[] }`、失败 `{ success: false, error }`；GET /api/health、/api/config 字段不变。
- normalizeComponent 输出结构不变（默认值填充、id 重新生成）——只改"不改入参"。
- 现有 128 单测全绿（+1 todo），lint 0 error；warning 计数变化需对账说明（v-html warning 预期减少）。

## Acceptance Criteria

1. `npm run build` 通过，入口主 chunk（dist/assets/index-*.js）未压缩原始体积 <300kB。
2. chunk 体积门禁脚本可独立运行（`npm run check:bundle` 或等价命令），主 chunk ≥300kB 时以非零码退出；CI 工作流包含该步骤。
3. VText 单测：含 `<script>`、`<img onerror>`、`javascript:` href 等载荷的 propValue 经渲染净化后不含可执行内容；白名单 HTML（如 `<b>`、`<span style>`）保留。浏览器走查：VText 富文本编辑与显示正常、注入载荷不执行。
4. ComponentList.vue 不再触发 vue/no-v-html warning；lint 总 warning 数变化有对账记录。
5. ai-backend：>1MB body 返回 413；同 IP 超速率返回 429；LLM 调用有超时（默认 60s）；/api/generate 失败响应的 error 字段不含内部错误栈/message 原文；grep 核对 key 不出现在任何 console/log 输出。以上以 ai-backend 单测或脚本验证（node 直接调服务或 supertest 等价手段，不新增依赖）。
6. `git ls-files ai-backend/.env` 为空；.gitignore 覆盖 `ai-backend/.env`；`ai-backend/.env.example` 存在且不含真实 key。
7. issues.md #1 #2 关闭：重试时序单测在 advanceTimersByTimeAsync 前断言 retry-1 已发生；normalizeComponent 有"入参不被修改"断言且实现为不可变写入。
8. 零功能退化：`npm run test:unit` 全绿（≥128 存量用例 + 新增）、`npm run build` 通过、浏览器主路径走查通过。

## Capabilities

### New Capabilities

- `text-sanitization`: 富文本组件（VText）propValue 的净化渲染与净化写回——白名单 HTML 保留、可执行内容（script/事件属性/javascript: 协议）剥离的行为契约。
- `ai-backend-service`: ai-backend Express 服务的请求约束（body 限制、速率限制、超时）与错误响应契约（内部错误不外泄）。

### Modified Capabilities

（无——ai-generation 的前端行为契约不变；normalizeComponent 不可变属实现细节；分包与门禁属构建工具，不构成行为规格。）

## Impact

- 构建配置：vite.config.js（manualChunks）、package.json（+dompurify、check:bundle 脚本）、.github/workflows（门禁步骤）。
- 前端源码：src/custom-component/VText/Component.vue（净化渲染/写回）、src/components/ComponentList.vue（图标渲染）、src/utils/aiGeneration.js（normalizeComponent 不可变）、src/utils/__tests__/aiGeneration.spec.js（断言加强 + 不可变断言）。
- 后端：ai-backend/server.js（中间件与错误处理）。
- 仓库卫生：ai-backend/.env（出库）、.gitignore、ai-backend/.env.example（新增）。
- 产物：.viberigor/issues.md（关闭 2 条）、architecture.md（数据流与测试计数对账）。
- 不影响：store、history 命令层、组件注册、持久化格式；无数据库/外部系统变更。
