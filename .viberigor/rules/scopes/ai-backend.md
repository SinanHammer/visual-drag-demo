# ai-backend 服务

适用路径：`ai-backend/**`

- 修改前先读服务端校验逻辑与 `src/schemas/component.schema.js`。
- 涉及 AI 组件输出的解析与校验时，先读 `ai-backend/` 源码再改。
- 验证：`npm run test:ai-validation`；涉及 AI 输出解析时补跑 `npm run test:unit`。
