# Design

## Context

主 chunk 1028.86 kB（gzip 340.61 kB）：element-plus 全量（main.js `app.use(ElementPlus)` + 全量 CSS，vite.config.js 虽已配 unplugin resolver 但被全量引入覆盖）、vue/pinia/router、lodash、应用代码；echarts（vue-echarts esm）与 ace 模式已被 Vite 自动拆为独立 chunk。vitest 环境为 node（无 jsdom）。ai-backend/server.js 单文件：`cors()` 全开放 + `express.json()` 无限制，catch 中 `error.message` 原文回传客户端，key 仅记"已配置"不出日志。VText 是 contenteditable 富文本组件（v-html 渲染 + innerHTML 写回），文件头已有 `eslint-disable vue/no-v-html`；ComponentList.vue:23 是唯一残留的 v-html lint warning（来源为开发者静态 svgIcons/iconfont）。CI 在 .github/workflows/ci.yml。前两阶段经验（archive/2026-12-04-split-main-store/knowledge.md、2026-12-04-split-ai-generator/knowledge.md）：行为保持重构须逐调用点核对 + 内置浏览器环境假象（hidden 标签页 transition 挂起）需旧版对照排除——本设计沿用该验证纪律。

## Goals / Non-Goals

**Goals:**

- 主 chunk（dist/assets/index-*.js）未压缩原始体积 <300kB，且 CI 有门禁防回退。
- VText propValue 渲染与写回均经白名单净化，可执行内容不进 DOM，富文本功能保留。
- ai-backend 具备请求体限制、速率限制、LLM 调用超时，错误响应不外泄内部信息。
- ai-backend/.env 出库，.env.example 提供配置样例。
- issues.md 2 条遗留关闭（重试时序断言、normalizeComponent 不可变）。

**Non-Goals:**

- 不改 element-plus 引入方式（不切按需注册）；不做生产级后端加固（认证/多租户/部署）；不重写 git 历史；不做 TS 迁移、新功能；不改 ai-generation 前端行为契约。

## Impact Analysis

- **Direct changes**: vite.config.js（manualChunks）、scripts/check-bundle.mjs（新增）、package.json（dompurify、jsdom、check:bundle 脚本）、.github/workflows/ci.yml（门禁步骤）、src/utils/sanitizeHtml.js（新增）、src/custom-component/VText/Component.vue、src/components/ComponentList.vue、src/utils/aiGeneration.js（normalizeComponent）、src/utils/__tests__/aiGeneration.spec.js、ai-backend/server.js、ai-backend/.env（出库）、ai-backend/.env.example（新增）、.gitignore、.viberigor/issues.md。
- **Upstream / downstream and interfaces**: `/api/generate` 请求响应字段契约不变（仅 error 文本从内部原文变为安全文案）；前端 fetch('/api/generate') 调用方不变；VText 对外 props 不变；check:bundle 依赖 build 产物（先 build 后门禁）。
- **Existing data and state**: localStorage 画布数据不变（存量数据中若含 HTML，渲染时经净化，属安全增强非破坏）；ai-backend/.env 工作区文件保留（仅出库），用户轮换 key 后改 .env 即可。

## Decisions

1. **manualChunks 用函数形式按包名分组**：`element-plus` → element-plus chunk；`vue/vue-router/pinia` → vue-vendor；`echarts/vue-echarts/zrender` → echarts；`ace-builds` → ace；其余随默认。理由：函数形式按依赖 id 匹配，能把传递依赖一并带走，比对象形式（只列入口包、易漏 transitive deps）可靠；不改引入方式是 grilling 确认的最小改动路线，按需注册收益大但回归面广（全部 UI 组件 + 全量 CSS 替换），单人工具不值得。验收以 build 产物实测为准，若主 chunk 仍 ≥300kB 则在该决策框架内补充分组（如 lodash-es）再验。
2. **体积门禁为独立 Node 脚本** `scripts/check-bundle.mjs`：扫描 dist/assets/index-*.js，主 chunk ≥300×1024 字节时退出码 1；package.json 加 `check:bundle`；ci.yml 在 build 步骤后追加。理由：脚本可本地复跑、CI 与本地同一命令，无新增依赖。
3. **净化收敛为共享工具** `src/utils/sanitizeHtml.js`：封装 `DOMPurify.sanitize`（默认白名单配置，保留 `<b>/<span style>` 等富文本常用标记与内联样式，剥离 script/事件属性/javascript: 协议）。VText 渲染处用 computed 净化、写回（handleInput/clearStyle/handleBlur 三处 emit 与赋值）先净化再入 store；ComponentList 图标 HTML 同样过该工具。理由：单一信任边界，审计面收敛到一个文件；DOMPurify 默认配置经广泛审计，优于手写过滤器（grilling Q9 决策）。
4. **ComponentList 的 iconfont fallback 改 `:class` 绑定**（`<span :class="['iconfont', 'icon-' + item.icon]">`），静态 SVG 字符串保留 v-html 但经 sanitizeHtml 工具净化，并加行级 eslint-disable 注释注明来源为开发者静态数据。理由：iconfont 分支无需 HTML 即可实现，直接消除一个注入面；SVG 分支用净化兜底。lint warning 计数变化在 verification.md 对账（vue/no-v-html 1 条消失，新增 eslint-disable 不产生 warning）。
5. **依赖新增 2 个**：`dompurify`（运行时，grilling Q9 已确认）+ `jsdom`（仅 devDependency，vitest 环境为 node，净化工具测试需要 DOM；测试文件用 `// @vitest-environment jsdom` 前缀限定，不影响其余 node 环境测试的速度）。理由：DOMPurify 运行必须有 window；jsdom 是 vitest 官方支持的环境实现，仅测试安装。
6. **后端限制全部手写、不加依赖**（grilling Q4 确认）：`express.json({ limit: '1mb' })`（超限 express 自身抛 413）；速率限制为内联中间件（Map<ip, {count, resetAt}> 固定窗口，/api/generate 每 IP 每 60s 10 次，超限 429 `{ success:false, error:'请求过于频繁，请稍后再试' }`）；LLM 超时——callOpenAI 的 fetch 加 `AbortSignal.timeout(AI_TIMEOUT_MS)`（默认 60000，env 可覆盖），anthropic SDK 客户端构造传 `timeout` 同值。
7. **错误外泄治理采用"可外泄/不可外泄"二分**：本服务自己构造的错误（prompt 缺失、key 未配置、校验失败、速率限制）返回具体中文文案；其余 catch 兜底一律记服务端日志（console.error 全量）并返回 `{ success:false, error:'生成失败，请稍后重试（详情见服务端日志）' }`，不再回传 `error.message` 原文。理由：校验文案与 LLM/网络层原文无法可靠区分（原文可能含 baseUrl、响应片段），白名单式放行优于黑名单过滤；前端展示"生成失败：<原因>"的契约保持，仅文案变通用。
8. **.env 出库用 `git rm --cached`**：工作区文件保留（服务继续可用）；.gitignore 增加 `ai-backend/.env`；新增 `.env.example`（键名齐全、值全为占位符）。不重写历史（grilling Q8 决策 c），key 轮换是用户本人待办。
9. **normalizeComponent 改不可变写入**：以展开运算符构造新对象返回，不再就地修改入参；输出结构与默认值填充完全不变（ai-generation 契约不受影响）；新增"入参对象不被修改"断言。重试时序断言同步加强：在 `advanceTimersByTimeAsync` 之前先断言 `events` 已含 `retry-1`（锁定 onRetry 在退避 sleep 之前）。

## Compatibility

- HTTP 契约：三个端点的请求/响应字段不变；error 字段语义保持"人读的失败原因"，仅文案从内部原文改为安全文案（前端展示路径不变）。
- 画布数据：localStorage v1 文档不变；VText 存量数据渲染时净化，属增强。
- VText：props 与编辑交互（双击编辑、粘贴转纯文本、blur 写回）不变；DOMPurify 默认白名单保留 contenteditable 产生的常见标记（b/i/u/span/br/div + 内联样式）。
- 无迁移窗口：净化即时生效，无存量数据转换。

## Regression Scope

- 全量单测（128 存量 + 新增净化/不可变/时序用例）。
- `npm run build` + `check:bundle`（阈值与实际产物双重核对）。
- lint warning 计数对账（预期 vue/no-v-html 1 条消失，其余不变）。
- 浏览器走查：画布拖拽/属性/撤销重做主路径、VText 富文本编辑与显示（含注入载荷不执行）、AI 对话框全流程（需启动 ai-backend，覆盖真实成功路径，补上上次走查未实测的预览/入库路径）。

## Rollback

按提交序 revert：分包与门禁（构建配置，回退即恢复原产物）、净化（两文件 + 工具，回退恢复原渲染）、后端加固（单文件）、.env 出库（`git add ai-backend/.env` 可重新入库，工作区文件从未删除）。无数据库/外部状态，无需备份步骤。

## Risks / Trade-offs

- [manualChunks 产生循环 chunk 警告或主 chunk 仍超标] → build 后实测核对；函数式分组按需补组（决策 1 预留调整空间），仍超标则将 lodash-es 等余量包补入 vendor 组。
- [DOMPurify 白名单误伤存量富文本（如自定义标签）] → 先 grep 存量 component-list 默认值与样例确认富文本标签集合；净化测试覆盖白名单放行用例；走查核对编辑显示一致。
- [速率限制误伤单人正常使用] → 10 次/60s 远高于单人交互频率；429 文案明确。
- [jsdom 拖慢全量测试] → 仅净化测试文件用 jsdom 前缀，其余保持 node 环境。
- [取消防御导致长 prompt 卡死事件循环] → AbortSignal.timeout 60s 上限；超限 429/413 提前拦截。
- [error 文案变通用后用户排障信息变少] → 服务端 console.error 全量保留，本地单人场景日志就在终端。

## Open Questions

无。
