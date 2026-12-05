# Git 工作流

通用做法按 `vr-git-workflow-and-versioning`，本文只列本项目约定和与它不同的地方。

- 分支：`main` 为主分支；功能开发用 `feature/*` 分支，完成后经验证合并回 `main`。
- CI 未通过不合并。
- 提交格式：`type(scope?): 描述`，type ∈ feat/fix/docs/style/refactor/perf/test/build/ci/chore/release，描述 ≤ 50 字符；由 `scripts/verify-commit.js` 在 commit-msg 钩子强制。
- 不做发布流程；`npm run build` 产物仅本地验证用。

依据：agents.md「Git 与发布」一节（2026-12-02 工程化改造确立，husky 与 verify-commit.js 已接入并验证）。
