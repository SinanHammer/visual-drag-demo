# 质量门禁：husky pre-commit + commit-msg 校验 + GitHub Actions CI（2026-12-02 确立）

为给后续重构提供保护网，确立三层必经检查：①husky pre-commit 跑 `lint:check`（eslint，0 error 门禁，88 个 warning 为存量不阻断）+ `test:unit`（vitest）；②commit-msg 由 scripts/verify-commit.js 校验提交格式（type(scope?): 描述 ≤50 字符）；③GitHub Actions（.github/workflows/ci.yml）跑 lint + stylelint + 单测 + build + 全部 smoke，合并前须绿灯。验证基线以 `.viberigor/artifacts/project/context/baseline.md` 为准。

**Consequences**: warning 存量允许新增警告（不阻断），但不得新增 error；Node 脚本在 husky 中须用 ESM import 语法（项目为 ESM，commit-msg 校验脚本已按此写）；基线里记录的已知失败不算新增。
