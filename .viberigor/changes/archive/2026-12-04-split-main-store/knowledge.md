---
modules: [store, history, shortcutKey, ContextMenu]
tags: [recordSnapshot, 命令模式, store拆分, facade, QA自动化]
problem_type: 架构
---

# 经验记录：split-main-store（拆 787 行 store 为子 store）

## 现象

阶段 5 审查发现：键盘 Delete/Ctrl+D/Ctrl+V 与右键菜单的删除/粘贴/图层调整共 9 处调用点，undo 会"撤销"出一个幽灵复制组件或层级错乱——操作本身看似生效。

## 根因

`recordSnapshot` 命令对象形态的语义是"只入栈不执行 execute()"（调用方自行应用变更，命令只管历史）。commit 723234f 迁移到命令模式时，这 9 处调用点只把命令对象传给 recordSnapshot 而没有先应用变更，导致入栈的是"把组件加上去/层级还原"的命令，而真实状态从未改变——undo 回放命令反而制造了幽灵复制。正常路径（Shape.vue 先应用再入栈、CommonAttr v-model 先改值）不受影响。

## 失败的尝试

无（缺陷确认后直接按语义修复）。

## 有效的方案

9 处调用点全部改调 store 自含历史的 recipe 形态 action（`store.deleteComponent()`、`store.paste(true/false)`、`store.upComponent()` 等），与 Toolbar/RealTimeComponentList 既有路径一致；ContextMenu 顺带删除 111 行重复实现。

## 验证证据

单测 112 passed / 1 todo；lint 0 error / 84 warning；13 项浏览器主路径走查全过（含全部修复项），console 无 error/warn。证据记录在变更 verification.md。

## 预防

- 调用 recordSnapshot 时：组件操作一律用 recipe 形态的 store action（自含历史）；命令对象形态只给已自行应用变更的路径（Shape 拖拽、属性面板）。新调用点可先查 recordSnapshot 双形态注释（src/store/history.js）。
- store 拆分采用"单 store id + 域模块函数显式传参 + facade 逐项列出导出键"模式（否决多 defineStore：storeToRefs 消费要求全部状态在同一 store 上）。后续拆其他大文件可复用。
- 浏览器 QA 注意：Vue patch 异步，断言前 sleep(300) 后重读；合成 KeyboardEvent 需显式 `{ keyCode, which }`（CDP pressKey 对带修饰键的 keyCode 不可靠）；组件卡是 dragstart-only，需 `new DataTransfer()` + DragEvent 模拟 DnD。
