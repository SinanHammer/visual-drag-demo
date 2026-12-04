# AI 输出走统一三段校验管线，后端复用前端校验工具

LLM 输出是不可信输入，直接渲染会注入非法数据或撑爆画布。决策：AI 返回文本必须依次经过 ①`intelligentJSONExtract`（src/utils/jsonRepair.js，容错提取 JSON）→ ②`validateComponentData`（src/utils/aiComponentValidation.js，按 component.schema.js 校验）→ ③前端 `normalizeComponent` + `validateAndClamp`（AIGenerator.vue:365-379，补默认值并裁剪数值）三段处理，任何一段失败即整批拒绝，不让半成品进画布。

**Considered Options**: ai-backend/server.js:4 直接复用前端 `src/utils/aiComponentValidation.js`（跨包 import '../src/...'），而不是在服务端重写一份校验——这是有意的：两处校验规则必须保持一致，单一权威实现优先于包边界整洁。拆分前后端工具时需先建立共享包或明确复制策略，不要默默分叉。
