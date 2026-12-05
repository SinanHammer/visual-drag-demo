# 测试基线

记录日期：2026-12-04　基于提交：3edead2（含本次新增的 `src/utils/__tests__/transform.spec.js` 特征测试）　环境：Windows 10.0.26300，Node v22.23.3，vitest 3.2.7

## 检查结果

项目没有的检查写“不适用”，有但没能运行的写明原因。

| 类别 | 命令 | 结果 | 备注 |
|---|---|---|---|
| 构建 | `npm run build` | ✓ 22.68s | 警告：主 chunk index 1028.91 kB（gzip 340.63 kB）> 500 kB，属已知存量，性能优化阶段处理，非阻断 |
| 类型检查 | 不适用 | — | JavaScript 项目，未接入类型检查 |
| Lint | `npm run lint:check` | ✓ 0 error / 88 warning | warning 为存量不阻断（门禁是 0 error）；不得新增 error |
| Lint | `npm run lint:style` | ✓ 无输出 | stylelint 通过 |
| 单元测试 | `npm run test:unit` | ✓ 10 个文件 91 passed / 1 todo | 含本次新增 transform.spec.js（6 例：getShapeStyle、旋转包围盒、getCanvasStyle、createGroupStyle、缩放快照分支） |
| 集成测试 | 不适用 | — | 无集成测试套件；smoke 脚本承担部分职责 |
| 端到端测试 | 不适用 | — | CI 无浏览器；UI 主路径靠人工浏览器走查 |
| Smoke | `npm run test:geometry` | ✓ GEOMETRY_SMOKE_OK | |
| Smoke | `npm run test:mouse-delta` | ✓ MOUSE_DELTA_OK | 验收线 max Δ < 1px，实测 0.48px（worst@30°） |
| Smoke | `npm run test:persistence` | ✓ PERSISTENCE_SMOKE_OK | |
| Smoke | `npm run test:retry` | ✓ RETRY_SMOKE_OK attempts=3 | |
| Smoke | `npm run test:gis-source` | ✓ passed=5 failed=0 | 非法数据源 fail-closed |
| Smoke | `npm run test:ai-validation` | ✓ AI_VALIDATION_SMOKE_OK | |
| Smoke | `npm run test:efficiency` | ✓ EFFICIENCY_B_OK pages=5 | stageA 需 LLM 服务，未补测（实验协议项，CI 不含） |
| CI | `.github/workflows/ci.yml` | 配置核实 | push/PR to main：lint:check → lint:style → test:unit → 6 项 smoke → build（Node 24） |
| 提交钩子 | pre-commit（lint:check + test:unit）、commit-msg（verify-commit.js） | ✓ 本次多次提交均通过 | husky |

## 已知失败

以后的运行里再出现这些失败，属于历史遗留，不算新增。

| 用例或检查 | 现象 | 原因（已知的话） | 处理计划 |
|---|---|---|---|
| componentValidator.spec.js | 1 例 todo（跳过） | 历史遗留占位 | 待确认后补写或删除 |
| eslint | 88 warning 存量 | no-unused-vars、max-len、vue/no-required-prop-with-default、vue/no-v-html 等 | 后续任务分批清零，不阻断提交 |
| build | 主 chunk > 500 kB 警告 | 无 manualChunks 分包 | 性能优化阶段处理（目标主 chunk < 300 kB） |

## 覆盖缺口

没有测试保护的关键模块或行为：

- `src/utils/decomposeComponent.js`：拆分依赖 DOM 测量（getBoundingClientRect），jsdom 无法还原，只能靠浏览器人工走查组合/拆分路径。
- `src/utils/events.js`、`src/utils/runAnimation.js`、`src/utils/shortcutKey.js`：DOM/浏览器行为，未自动化。
- store 的 compose/decompose、undo/redo 全链路（当前 mainStore.spec.js 仅 4 例，history 命令 7 例独立覆盖）。
- 预览截图（html-to-image）与画布缩放 UI 交互。

本次已补的关键保护：组合/拆分与缩放的核心纯函数（createGroupStyle、getComponentRotatedStyle、getCanvasStyle、getShapeStyle、changeComponentsSizeWithScale 快照分支）→ `src/utils/__tests__/transform.spec.js`。
