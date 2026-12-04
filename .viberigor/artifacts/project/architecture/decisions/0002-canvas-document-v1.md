# 画布持久化采用版本化文档（v1）+ 迁移期旧键双写

画布数据原来以裸数组存 localStorage（`canvasData`/`canvasStyle`），无版本、无校验，结构演进会直接弄坏旧数据。现状（src/utils/canvasPersistence.js）：`{ version: 1, components, canvasStyle }` 文档格式写入新键 `canvasDocument`，`migrateCanvasDocument` 兼容旧裸数组与 version 0；迁移期 Toolbar.vue:319-323 双写新旧键，读取端（Home.vue:112-119）优先 v1 文档 + schema 校验，失败回退旧键。

**Consequences**: `canvasData`/`canvasStyle` 旧键在迁移期结束前不能删除；`version` 字段是后续格式演进的唯一升级入口，改文档结构必须升版本并补 `migrateCanvasDocument` 分支。
