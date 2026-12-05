# Tasks

## 1. 分包与体积门禁（性能）

- [x] 1.1 manualChunks 分包，主 chunk <300kB
  - Files: vite.config.js
  - Steps: build 基线记录（主 chunk 1028.86 kB）→ 增加函数式 manualChunks（element-plus / vue+vue-router+pinia / echarts+vue-echarts+zrender / ace-builds）→ build 实测 → 若 ≥300kB 在决策 1 框架内补分组（如 lodash-es）再验
  - Verify: `npm run build` 通过且 dist/assets/index-*.js 未压缩原始体积 <300kB（ls 实测记录数值）
- [x] 1.2 体积门禁脚本与命令
  - Files: scripts/check-bundle.mjs（新增）、package.json
  - Steps: 写脚本（扫描 dist/assets/index-*.js，≥300×1024 字节退出码 1 并打印超标 chunk 明细）→ package.json 加 `"check:bundle": "node scripts/check-bundle.mjs"`
  - Verify: 产物达标时 `npm run check:bundle` 退出码 0；临时把阈值调低复跑确认退出码 1 后还原
  - Depends on: 1.1
- [x] 1.3 CI 接入门禁
  - Files: .github/workflows/ci.yml
  - Steps: build 步骤后追加 `npm run check:bundle`
  - Verify: 本地模拟 CI 关键命令序列通过；推送后 CI 全绿（用户推送时确认）
  - Depends on: 1.2
  - No test needed: 配置改动，验证手段即命令本身

## 2. XSS 净化（CRITICAL 修复）

- [x] 2.1 安装 dompurify 与 jsdom
  - Files: package.json、package-lock.json
  - Steps: `npm i dompurify` + `npm i -D jsdom`
  - Verify: `npm run test:unit` 全绿无回归；`npm run lint:check` 0 error / warning 计数不变
- [x] 2.2 sanitizeHtml 工具（TDD 先红后绿）
  - Files: src/utils/sanitizeHtml.js（新增）、src/utils/__tests__/sanitizeHtml.spec.js（新增，文件头 `// @vitest-environment jsdom`）
  - Steps: 先写失败测试（script 剥离、onerror 剥离、javascript: 协议剥离、白名单 `<b>`/`<span style>` 保留、空值/非字符串容错）→ 实现 DOMPurify 默认白名单封装 → 测试转绿
  - Verify: `npx vitest run src/utils/__tests__/sanitizeHtml.spec.js` 全绿（≥5 例）
  - Depends on: 2.1
- [x] 2.3 VText 渲染与写回接线
  - Files: src/custom-component/VText/Component.vue
  - Steps: 渲染两处 v-html 改绑定 computed 净化值；写回三处（handleInput、clearStyle、handleBlur）先 sanitizeHtml 再入 store；确认双击编辑/粘贴转纯文本行为不变
  - Verify: 2.2 全绿 + 存量全量测试无回归；浏览器走查：富文本编辑显示正常、注入 `<img onerror>` 的画布渲染不执行脚本
  - Depends on: 2.2
- [x] 2.4 ComponentList 图标改造
  - Files: src/components/ComponentList.vue
  - Steps: iconfont fallback 改 `<span :class="['iconfont', 'icon-' + item.icon]">`；SVG 分支 getIcon 返回值过 sanitizeHtml；v-html 行加行级 eslint-disable 注释注明来源为开发者静态数据
  - Verify: `npm run lint:check` 中 ComponentList 不再出现 vue/no-v-html warning（对账记录 warning 总数变化）；左侧列表各分组图标显示正常（浏览器走查）
  - Depends on: 2.2

## 3. ai-backend 加固

- [x] 3.1 请求限制与错误治理（TDD 先红后绿）
  - Files: ai-backend/server.js、scripts/backend-hardening-smoke.mjs（新增）
  - Steps: 先写 smoke 脚本（子进程起测试端口服务 + fetch 断言）→ 实现：express.json({limit:'1mb'})、内联 IP 固定窗口限流中间件（60s/10 次，429 文案）、AI_TIMEOUT_MS 超时（callOpenAI 加 AbortSignal.timeout、Anthropic client 传 timeout）、catch 二分（自有错误原文 / 内部错误通用文案 + 服务端全量日志）→ 脚本转绿：413（>1MB body）、429（连发 11 次）、缺 prompt 400 具体文案、dummy key + 不可达 baseUrl 返回通用文案且不含 baseUrl/error 原文、AI_TIMEOUT_MS=100 快速超时失败
  - Verify: `node scripts/backend-hardening-smoke.mjs` 全过；package.json 加 `"test:backend-hardening"` 命令
  - Depends on: 1.1（无硬依赖，仅提交顺序）
- [x] 3.2 .env 出库与配置样例
  - Files: ai-backend/.env（git rm --cached）、.gitignore、ai-backend/.env.example（新增）
  - Steps: `git rm --cached ai-backend/.env`（工作区保留）→ .gitignore 增加 `ai-backend/.env` → 新增 .env.example（全部键名 + 占位值，注明 AI_TIMEOUT_MS）
  - Verify: `git ls-files ai-backend/.env` 为空；`git check-ignore ai-backend/.env` 命中；.env.example 不含真实 key
  - No test needed: 仓库卫生改动，验证即 git 命令
  - Depends on: 3.1

## 4. 遗留清理（issues.md #1 #2）

- [x] 4.1 normalizeComponent 不可变写入
  - Files: src/utils/aiGeneration.js、src/utils/__tests__/aiGeneration.spec.js
  - Steps: 新增失败断言（传入对象经 normalizeComponent 后无新增键、引用字段未被就地改写）→ 实现改为展开构造新对象 → 转绿；输出结构快照断言不变
  - Verify: `npx vitest run src/utils/__tests__/aiGeneration.spec.js` 全绿（含新不可变断言）
  - Depends on: 无
- [x] 4.2 重试时序断言加强
  - Files: src/utils/__tests__/aiGeneration.spec.js
  - Steps: 「第 2 次成功」用例在 `advanceTimersByTimeAsync(1000)` 之前先断言 `events` 已含 `retry-1`（锁定 onRetry 在退避 sleep 之前）
  - Verify: `npx vitest run src/utils/__tests__/aiGeneration.spec.js` 全绿；人为把实现改成 sleep 后调用时该测试变红（对照验证后还原）
  - Depends on: 无

## 5. 集成验证与收官

- [x] 5.1 全量验证与浏览器走查
  - Files: .viberigor/changes/stage3-perf-security/verification.md（新增）
  - Steps: `npm run test:unit`（128 存量 + 新增全绿）、`npm run lint:check`（0 error，warning 对账：预期 vue/no-v-html 1 条消失）、`npm run build` + `npm run check:bundle`、启动 dev server + ai-backend 走查：画布主路径（拖拽/属性/撤销重做）、VText 富文本编辑与注入载荷、左侧列表图标、AI 对话框全流程（含真实成功路径的预览/入库，补上次未实测路径）→ verification.md 按模板落稿
  - Verify: verification.md 验收条件 1-8 逐条有证据
  - Depends on: 1.3、2.3、2.4、3.2、4.1、4.2
- [x] 5.2 收官对账
  - Files: .viberigor/issues.md、.viberigor/artifacts/project/architecture/architecture.md、.viberigor/state/workflow-state.md
  - Steps: issues.md #1 #2 标关闭；architecture.md 更新（sanitizeHtml/utils 模块行、ai-backend 约束、构建产物数字）+ 三阶段验收指标逐条对账（CI 全绿、纯函数覆盖、eslint 0 error、store <300 行、主 chunk <300kB、零功能退化）；关闭执行段 8
  - Verify: 对账表逐条有命令输出或链接佐证
  - Depends on: 5.1
