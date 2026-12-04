# store 与历史命令

适用路径：`src/store/**`、`src/utils/history/**`

- 修改前先读相关源码与 `test:unit` 用例，确认历史命令（撤销/重做）的语义。
- `src/store/index.js` 是 Pinia 状态入口，历史命令通过 `src/utils/history/` 的命令模式实现。
- 验证：`npm run test:unit`；视改动范围补跑 `npm run test:persistence`、`npm run test:geometry`、`npm run test:mouse-delta`。
