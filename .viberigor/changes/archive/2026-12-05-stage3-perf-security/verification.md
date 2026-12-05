# 验证记录：stage3-perf-security

任务起点提交：0dcb06f（阶段3产物提交，其后为纯实现提交序列 3b67576 → 组2 → 组3 → 70eccb1）

## 任务验证

| 任务 | 运行的命令或检查 | 结果 | 备注 |
|---|---|---|---|
| 1.1 manualChunks 分包 | `npm run build` + 产物 ls | 主 chunk 11.09 kB（基线 1028.86 kB）；vendor 独立 chunk：element-plus 905.15 / echarts 772.88 / ace 552.24 / vue-vendor 121.61 kB | 函数式分组按依赖 id 匹配传递依赖 |
| 1.2 门禁脚本 | `npm run check:bundle`；临时阈值 1kB 复跑 | 通过时退出码 0（index-DW_d_xUZ 0.43 kB、index-t1G-2fSs 10.85 kB）；阈值调低后退出码 1 并打印超标明细，还原后复跑通过 | 正负两向验证 |
| 1.3 CI 接入 | ci.yml build 步骤后追加 `npm run check:bundle` | 本地命令序列模拟通过 | CI 全绿在用户推送时确认 |
| 2.1 依赖安装 | `npm i dompurify` + `npm i -D jsdom` | 安装成功，存量测试无回归 | jsdom 仅 dev |
| 2.2 sanitizeHtml TDD | `npx vitest run src/utils/__tests__/sanitizeHtml.spec.js` | 红（模块不存在）→ 绿，5 passed | script 剥离/事件属性/javascript: 协议/白名单保留/非字符串容错 |
| 2.3 VText 接线 | 2 处渲染 v-html 改 `sanitizedPropValue` computed；handleInput/clearStyle/handleBlur 三处写回先净化 | 全量测试无回归；浏览器走查通过（见 QA） | 含存量数据渲染净化 |
| 2.4 ComponentList | iconfont fallback 改 `:class` 绑定；SVG 分支经 sanitizeHtml；lint 对账 | ComponentList 不再出现 vue/no-v-html warning | 见验收 4 对账 |
| 3.1 后端加固 TDD | `node scripts/backend-hardening-smoke.mjs` | 红 7 通过 / 7 失败 → 绿 **16 通过 / 0 失败** | 场景：413、429（10 放行 1 拦截+文案）、400 prompt 文案、内部错误通用文案不外泄 baseUrl/原文/key、AI_TIMEOUT_MS=100 快速失败走重试 |
| 3.2 .env 出库 | `git rm --cached ai-backend/.env`；.gitignore 增补；.env.example 补 AI_TIMEOUT_MS | `git ls-files ai-backend/.env` 为空；`git check-ignore ai-backend/.env` 命中；.env.example 全占位符 | 工作区文件保留；key 轮换为用户待办 |
| 4.1 normalizeComponent 不可变 | 新增「不修改传入对象、引用字段不就地改写」断言（红）→ 展开构造新对象（绿） | `npx vitest run src/utils/__tests__/aiGeneration.spec.js` 17 passed；输出结构断言不变（含 linkage 引用保留） | issues #2 |
| 4.2 重试时序断言加强 | advanceTimersByTimeAsync(0) 冲刷微任务后先断言 `events === ['fetch-1','retry-1']`；对照验证：实现改为 sleep 后调用时测试变红，还原后全绿 | 全量 134 passed | issues #1 |
| 5.1 集成验证 | 见回归验证 + QA | 全部通过 | |
| 5.2 收官对账 | issues.md #1 #2 关闭 + 新增 3 条范围外问题；architecture.md 对账 | 见交付 | |

## 回归验证

| 类别 | 命令 | 结果 | 新增失败 | 历史遗留 |
|---|---|---|---|---|
| 静态检查 | `npm run lint:check` | 0 error / **82 warning** | 无 | 82 条与基线对账见验收 4 |
| 单元 | `npm run test:unit` | **134 passed / 1 todo**（128 存量 + 6 新增） | 无 | 1 todo 为历史遗留 |
| 集成 | `npm run build` + `npm run check:bundle` | 通过（27.5s）；主 chunk 10.85 kB 过门禁 | 无 | vendor chunk >500kB 警告为设计预期（独立分包） |
| 后端 | `node scripts/backend-hardening-smoke.mjs` | 16/16 | 无 | — |
| 兼容性回归 | 未运行（无 e2e 套件） | — | — | — |
| 端到端 | 浏览器走查代替（见 QA） | 见 QA | 无 | — |

## QA

dev server（localhost:8080）+ ai-backend（:3001，真实 deepseek 配置）+ Qoder 内置浏览器实测（页内脚本驱动）：

| 路径 | 结果 |
|---|---|
| 编辑器加载、左侧四组列表渲染、SVG 图标正常 | 通过 |
| HTML5 拖拽「文字」入画布（dragstart/drop 合成事件） | 通过（shapes=1） |
| VText 渲染净化：属性面板注入 `<img onerror>` + `<script>` + `javascript:` href → DOM 为 `<b>粗体保留</b><img src="x"><a>链接</a>`，`window.__xss` 未置位 | 通过 |
| VText 编辑写回：contenteditable 内键入文本（浏览器转义为实体）→ store 无可执行内容 | 通过 |
| VText blur 写回：innerHTML 直写原始 HTML（script+onerror+span style）→ blur 后 store 为 `前缀<img src="x"><span style="color:red">红字</span>后缀`，onerror/script 剥离、白名单保留、无执行 | 通过 |
| AI 对话框打开、输入、进度（20→40→60→75→100） | 通过 |
| **AI 真实成功路径（补上阶段未实测缺口）**：生成 → 预览 → 确认添加 → store 0→1、画布渲染、对话框关闭 | 通过 |
| **重试路径真实触发**：后端语义校验 500 → 前端「准备重试」→ 第 2 次成功 | 通过（两次实测） |
| 后端错误二分文案：`生成组件语义校验失败: ...` 具体文案原样回传（自有错误） | 通过 |
| 预览冲突标记 + 确认按钮按设计禁用（`:disabled="hasValidationErrors"`，组件与画布既有组件重叠时） | 通过（按设计行为） |
| 撤销/重做按钮可用，无控制台错误 | 通过 |

### 走查中发现的环境/既有行为（非本次回归）

- 大屏组件分组图标空白：`el-icon-*` fallback class 与 iconfont.css、Element Plus 图标规则均不匹配——新旧实现 DOM 实测均 0 宽，非本次回归。记 issues.md #3。
- AI 确认入库后需两次撤销：`addComponent` 内部与 `confirmInsert` 各记一次快照，重复入栈——阶段②已有行为。记 issues.md #4。
- 多组件生成时组件互相重叠 → 后端语义校验拒绝 → 3 次重试全失败：AI 布局质量与提示词问题，校验与重试均按设计工作。记 issues.md #5。

## 规格一致性

vr-spec-verify 于阶段 5 执行（2026-12-05，核对基线 8b12490 工作区）。

| 维度 | 状态 |
|---|---|
| Completeness | 12/12 任务完成（tasks.md 全部 [x]，逐项与代码/脚本/配置核对）；2 个 delta spec 共 6 条 ADDED 需求全部在代码中找到实现；无 REMOVED/RENAMED 需求 |
| Correctness | 6/6 需求实现与意图一致；9/16 场景有自动化测试覆盖（sanitizeHtml.spec 5 例 + backend-hardening smoke 16 断言 + aiGeneration 不可变/时序断言），其余 7 场景由 QA 走查或实现核对佐证（见 WARNING） |
| Coherence | design 9 项决策全部遵循（manualChunks 函数式、check-bundle 独立脚本、sanitizeHtml 单一信任边界、ComponentList :class 改造、dompurify+jsdom 依赖、后端手写限制、错误二分、.env 出库方式、normalizeComponent 不可变）；代码模式与项目一致 |

### CRITICAL

无。

### WARNING

- 场景未自动化覆盖（实现核对与 QA 佐证）：
  - text-sanitization「编辑写回被净化」「存量数据渲染安全」2 场景：VText 为组件级逻辑无单测挂载，QA 走查三条净化路径实测佐证（handleInput:86 / clearStyle:123 / handleBlur:127 均先 sanitizeHtml 再写回）。
  - ai-backend-service「窗口后恢复」场景：smoke 未测窗口过期后放行；实现为固定窗口重置（server.js:20-22），逻辑直观。
  - ai-backend-service「key 未配置返回具体文案」场景：smoke 未测该路径；实现存在（server.js:269-274），缺 prompt 400 已覆盖同类的自有错误分支。
  - ai-backend-service「响应与日志不含密钥」：smoke 仅断言响应体不含 dummy key；服务端日志侧由实现核对（server.js:335 仅打印「已配置」，全文件无 apiKey 值输出）佐证。
  建议：后续如引入组件挂载测试或 e2e 时补齐前两条；后端三条属低风险分支，可维持现状。

### SUGGESTION

- design.md 决策 7 的通用文案写作「生成失败，请稍后重试（详情见服务端日志）」，实现与 proposal 为「生成失败，请稍后重试」。语义一致，仅为文档措辞差异，无需改代码；可选：将 design.md 措辞对齐。

### Assessment

No critical issues. 4 warning（均为场景自动化覆盖缺口，有 QA 走查或实现核对佐证，不阻塞）、1 suggestion（文档措辞对齐）。

## 验收条件

| 验收条件 | 证据 | 结论 |
|---|---|---|
| 1. build 通过且主 chunk <300kB | build 27.5s 通过；主 chunk 11.09 kB（1028.86 kB → 11.09 kB，-98.9%） | 通过 |
| 2. 门禁脚本独立可运行 + CI 步骤 | `npm run check:bundle` 退出码 0/1 双向验证；ci.yml 已含该步骤 | 通过 |
| 3. 净化单测 + 浏览器走查 | sanitizeHtml.spec 5 例全绿；QA 三条净化路径实测无执行 | 通过 |
| 4. ComponentList 无 v-html warning + 对账 | warning 84 → 82：ComponentList vue/no-v-html 消除（-1）、VText computed 转正式使用（no-unused-vars -1）、VText 预览行 max-len 先增后改行消除（±0） | 通过 |
| 5. 后端限制逐项可验 | smoke 16/16：413（>1MB）、429（11 次并发恰 1 拦截）、400 prompt 具体文案、内部错误通用文案且不含 baseUrl/ECONNREFUSED/key、AI_TIMEOUT_MS=100 快速失败；key 不入日志（server.js 仅打印「已配置」，无 apiKey 值输出） | 通过 |
| 6. .env 出库 | `git ls-files ai-backend/.env` 空、`git check-ignore` 命中、.env.example 全占位符（含 AI_TIMEOUT_MS 说明） | 通过 |
| 7. issues #1 #2 关闭 | 时序断言先于退避时钟推进锁定 retry-1（含变异对照验证）；normalizeComponent 有不可变断言且实现为展开构造新对象 | 通过 |
| 8. 零功能退化 | test:unit 134 passed（128 存量全保留）；build 通过；QA 主路径（拖拽/属性/撤销重做/AI 全流程）走查通过 | 通过 |

## 审查

阶段 6 代码审查（独立子 agent，2026-12-05，范围 0dcb06f..8b12490）。

审查者独立复跑验证佐证：test:unit 134 通过 / 1 todo；lint:check 0 error / 82 warning（与 84→82 对账一致）；check-bundle 对当前代码产物通过（dist 09:52 晚于最后提交 09:51）。

**核对为正确的关键点**：限流不信任 X-Forwarded-For（req.ip 取 socket 地址）；413/429 中间件顺序正确；固定窗口重置正确；v-html 全仓仅 VText×2 + ComponentList×1 且全部经 sanitizeHtml，写回三处先净化；smoke 超时断言与实现核算相符（≈3.4s < 8s）；fake timers 时序断言与不可变断言均非恒真；.env 出库验证通过；manualChunks 分包实测正确。

### CRITICAL

无。

### WARNING

用户裁定（2026-12-05）：#1 #3 修复，#2 #4 接受。

1. **JSON 解析错误走 Express 默认 handler 泄露 stack**（server.js:35-43）——**已修复（TDD）**：smoke 新增场景 6（畸形 JSON → 400 JSON、不泄露 stack，红 3 断言失败复现泄露）；server.js 错误中间件补 `entity.parse.failed` → 400「请求体格式错误，请检查 JSON」+ 终态兜底 handler（未预期错误 → 通用 JSON 500，全量进服务端日志）。smoke 20/20 全绿。
2. **限流 Map 永不清扫过期条目**（server.js:14-24）——**接受**：本地工具级风险低。
3. **iconfont fallback 丢失 font-size:20px**（ComponentList.vue:25 + 195-197）——**已修复**：scoped 样式改 `&.iconfont { font-size: 20px }` 匹配同元素类。lint warning 对账：修复引入 server.js 兜底 handler `next` 未使用 warning 1 条（4 参签名必需），以 eslint-disable 行内注释处理，最终 82 warning / 0 error 与修复前持平。
4. **自有错误识别用 startsWith 硬编码文案清单**（server.js:299-300）——**接受**：无泄露风险（反向不成立），文案改动退化方向安全。

### SUGGESTION

1. check-bundle.mjs:5 — dist 不存在时 ENOENT 原始堆栈，建议 try/catch 给友好提示。
2. vite.config.js:15 — 子串匹配使 vue-vendor 吞掉 vue-echarts/vue-demi；仅分组精度问题，可改 `/` 边界匹配。
3. backend-hardening-smoke.mjs — 端口 3901-3905/3910 硬编码，被占用时错误信息不指向端口冲突；可选启动前探测。
4. server.js:160-175（存量非本次引入）— withRetry 无条件重试所有错误，isRetryableError 是死代码；可留 issues。
5. aiGeneration.js:63-65 — 不可变仅指顶层不写入，events/linkage/animations 为浅拷贝共享引用；输入即 JSON.parse 产物实际无害，注释可注明语义。

### Assessment

可交付。无 CRITICAL，安全目标主体达成且有真实测试佐证；WARNING #1（stack 泄露缺口）建议修复后交付，#2 #3 #4 可修复或明确接受。

## 交付

变更说明：性能（分包）+ 安全（XSS 修复、后端加固、密钥出库）+ 遗留清理；对外契约仅 AI 失败响应 error 文案变通用（规格 text-sanitization / ai-backend-service 已覆盖）。

| 步骤 | 状态 | 链接或说明 |
|---|---|---|
| 正式规格已同步 | 待阶段 7 | specs/text-sanitization、specs/ai-backend-service |
| 变更归档 | 待阶段 7 | |
| PR | 待用户决定 | 本地提交序列，不自动推送 |
| 合并 | 待用户决定 | |

用户人工待办：轮换 LLM API key（.env 已在 GitHub 历史）；真实浏览器确认 AI 对话框取消动画（阶段②收尾凭证）。

本任务记下的范围外问题：新增 3 条（大屏组件图标空白、AI 入库双重快照、多组件生成重叠重试全败），见 .viberigor/issues.md。
