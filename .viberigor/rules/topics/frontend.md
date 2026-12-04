# 前端工程

通用做法按 `vr-frontend-ui-engineering`，本文只列本项目约定和与它不同的地方。

- UI 文案、代码注释、toast 均使用中文。
- 样式使用 SCSS，全局自动注入 `@/styles/variable.scss`；样式规则由 `npm run lint:style` 检查。
- 代码风格由 eslint 强制：4 空格缩进、单引号、无分号、多行尾逗号。
- 有 UI 改动时在浏览器走通主路径（拖拽、属性配置、撤销重做、预览）再报告完成。

依据：agents.md「界面约定」一节（2026-12-02 确立，eslint / stylelint 配置佐证）。
