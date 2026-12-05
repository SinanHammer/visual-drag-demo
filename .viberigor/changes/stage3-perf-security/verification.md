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

vr-spec-verify 于阶段 5 执行（本文件在阶段 4 交付时先记录实现侧证据，一致性核对结果在阶段 5 补记）。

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

阶段 6 代码审查（独立子 agent）待执行。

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
