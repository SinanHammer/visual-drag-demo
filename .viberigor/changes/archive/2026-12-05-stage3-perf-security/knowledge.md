---
modules: [utils, custom-component, ai-backend, scripts, build]
tags: [manualChunks, DOMPurify, XSS净化, 后端加固, 体积门禁, .env出库]
problem_type: 性能与安全
---

# 经验记录：stage3-perf-security（性能分包 + XSS 净化 + 后端加固）

## 现象

主 chunk 1028.86kB（gzip 340.61）；VText 双 v-html 直渲 propValue 构成 XSS 链路（存量/导入/AI 数据均可注入）；ai-backend 无请求体限制、无限流、无超时、内部错误原文（含 baseUrl/ECONNREFUSED/key）直接回传；ai-backend/.env 含真实 key 已推送 GitHub。

## 根因

- Vite 默认单 chunk 打包，element-plus/echarts/ace 等大依赖未分组。
- 富文本渲染与写回（input/blur/clearStyle 直写 innerHTML）全链路无信任边界。
- 本地 Express 服务按"能跑就行"演化，错误处理走 Express 默认 handler。

## 失败的尝试

无。

## 有效的方案

- **manualChunks 函数式分组**：`id.includes('node_modules')` 才匹配，按包名函数分组（element-plus/vue-vendor/echarts/ace），主 chunk 1028.86 → 11.09kB；体积门禁独立脚本 `scripts/check-bundle.mjs`（主 chunk <300kB，exit 1）接 CI，负向验证（临时调低阈值）确认门禁真的会拦。
- **DOMPurify 单一信任边界**：`sanitizeHtml.js`（7 行：非字符串原样返回 + DOMPurify.sanitize）收敛全部净化；VText 渲染走 sanitizedPropValue computed、三处写回先净化；ComponentList SVG 分支净化 + iconfont fallback 改 `:class` 绑定消 v-html。
- **后端手写加固**（不加依赖）：express.json limit '1mb' + 413/parse.failed 错误中间件 + 终态兜底 500；Map 固定窗口限流（req.ip 取 socket 地址，不信任 X-Forwarded-For）；AbortSignal.timeout + AI_TIMEOUT_MS；错误二分（自有错误 startsWith 文案清单回具体文案，内部错误 console.error 全量 + 通用文案）。
- **smoke 测试模式**：`scripts/backend-hardening-smoke.mjs` 每场景子进程独立实例（dummy key、不可达 baseUrl `http://127.0.0.1:9`、并发 11 验证恰 10 放行 1 拦截、hang server + AI_TIMEOUT_MS=100），不依赖真实 API key，6 场景 20 断言。
- **.env 出库**：`git rm --cached` 不重写历史 + .gitignore + .env.example 全占位符；key 在 GitHub 历史中，轮换为用户人工待办。

## 验证证据

test:unit 134 passed（sanitizeHtml 5 例 + aiGeneration 不可变/时序断言）；smoke 20/20；lint 0 error / 82 warning（84→82 对账）；build+check:bundle 通过；浏览器走查含 AI 真实成功路径与重试路径。独立子 agent 代码审查 + vr-spec-verify（6/6 需求落点核对）。证据记录在变更 verification.md。

## 预防

- 错误中间件只处理单一 err.type 会漏：`entity.parse.failed`（畸形 JSON）落到 Express 默认 handler 会把 stack 写进 HTML 500；凡做错误二分必须配终态兜底 handler。审查 WARNING #1 修复（TDD：smoke 场景先红复现泄露再改绿）。
- Vue scoped 样式 `:deep(.iconfont)` 编译为后代选择器，**不匹配**通过 `:class` 绑定落在同一元素上的类；同元素类要写 `&.iconfont`。改 class 绑定时同步检查 scoped 选择器。
- normalizeComponent 类"规范化"函数用展开构造新对象（不可变），测试断言入参 JSON 不变性；浅拷贝共享引用（events/linkage/animations）在输入为 JSON.parse 产物时无害，注释注明语义。
- vitest fake timers 断言重试时序：先 `advanceTimersByTimeAsync(0)` 冲刷微任务再断言 onRetry 先于退避 sleep，配合变异对照验证（改实现看测试变红）。
- 遗留（记入 .viberigor/issues.md #3 #4 #5）：大屏组件图标空白（el-icon-* fallback 与 iconfont.css 不匹配）、AI 入库双重快照、多组件生成重叠致重试全败；审查接受的 WARNING：限流 Map 惰性清扫、startsWith 文案清单弱耦合。
