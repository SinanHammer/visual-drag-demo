# editor-store Specification

## Purpose

补记 visual-drag-demo 编辑器主 store 的现有行为契约。该能力此前无正式规格；以代码与现有测试的实际行为为准做首次规格化，不引入新行为。

## Requirements

### Requirement: 组件数据管理
store SHALL 维护画布组件数组 componentData，支持追加、指定位置插入、替换与删除；删除当前选中组件时 SHALL 同时清空选中态（curComponent/curComponentIndex 置 null）。

#### Scenario: 追加组件到末位
- **WHEN** 调用 addComponent 传入不带 index 的新组件
- **THEN** 组件被追加到 componentData 末位，数组长度的增加量为 1

#### Scenario: 删除选中组件清空选中态
- **WHEN** 组件为当前选中且按其索引调用 deleteComponent
- **THEN** 该组件从 componentData 移除且选中态变为空

### Requirement: 撤销与重做
store SHALL 以命令模式维护撤销/重做双栈：变更经 recordSnapshot 入栈；undo/redo SHALL 回放对应命令并在完成后把选中组件校正到 componentData 中的当前位置（找不到则清空选中）；新命令入栈 SHALL 清空重做栈；栈深 SHALL 以 50 为上限裁剪；同一描述的连续变更 SHALL 在合并窗口内合并为一条。

#### Scenario: 变更后撤销恢复
- **WHEN** 组件位置被 updateComponentPosition 修改后调用 undo
- **THEN** 该组件位置恢复为修改前的值，且重做栈可 redo 回修改后的值

#### Scenario: 撤销后新变更清空重做栈
- **WHEN** undo 后调用 recordSnapshot 记录新变更
- **THEN** redoStack 被清空，redo 不可用

### Requirement: 快照记录双形态
recordSnapshot SHALL 同时接受两种入参：recipe 函数（经 immer produceWithPatches 应用到 componentData 并包成快照命令）或具备 execute/undo 的命令对象（直接入栈执行路径）。

#### Scenario: recipe 形态应用变更并入栈
- **WHEN** 传入修改 draft 的函数调用 recordSnapshot
- **THEN** componentData 被更新且撤销栈新增一条可撤销记录

#### Scenario: 命令对象形态直接入栈
- **WHEN** 传入带 execute/undo 方法的命令对象调用 recordSnapshot
- **THEN** 命令进入撤销栈且不经过 immer 处理

### Requirement: 选中组件的元信息操作
针对当前选中组件，store SHALL 支持添加/移除/修改动画、设置/移除事件、锁定/解锁；未选中组件时这些操作 SHALL 为无操作。

#### Scenario: 未选中时添加动画为无操作
- **WHEN** curComponent 为空时调用 addAnimation
- **THEN** componentData 不发生变化且撤销栈不变

### Requirement: 图层调整
store SHALL 支持选中组件上移/下移/置顶/置底并同步选中索引；已在顶部或底部时 SHALL 提示"已经到顶了"或"已经到底了"且不改变组件顺序。

#### Scenario: 置顶移动到末位
- **WHEN** 选中组件不在末位时调用 topComponent
- **THEN** 该组件移动到 componentData 末位且选中索引指向末位

#### Scenario: 顶部再上移提示
- **WHEN** 选中组件已在末位时调用 upComponent
- **THEN** 出现"已经到顶了"提示且 componentData 顺序不变

### Requirement: 复制粘贴剪切
store SHALL 支持复制/粘贴/剪切选中组件：粘贴生成新 id 并在快捷键路径偏移 10px 或在鼠标路径落到右键菜单位置；剪切复用复制后删除原组件并标记剪切态；剪切后粘贴 SHALL 清空剪贴板；在剪切未粘贴期间发起新的复制或剪切 SHALL 先把被剪组件恢复到原位置。

#### Scenario: 快捷键粘贴偏移 10 像素
- **WHEN** 复制组件后以非鼠标路径调用 paste
- **THEN** 新组件 id 与原组件不同且 style.top/style.left 各比原值大 10

#### Scenario: 剪切粘贴后剪贴板清空
- **WHEN** 剪切组件后调用 paste
- **THEN** 组件出现在新位置且剪贴板被清空

### Requirement: 组合与解组
store SHALL 把区域选择内的组件合成 Group 组件并支持把 Group 解组还原为独立子组件；两者均作为可撤销命令记录。区域选择中的嵌套 Group SHALL 先解组再并入新组。

#### Scenario: 区域内组件合成一组
- **WHEN** 区域选择包含多个组件时调用 compose
- **THEN** componentData 中这些组件被一个 Group 组件替换且新组被选中

#### Scenario: 解组还原子组件
- **WHEN** 选中 Group 组件调用 decompose
- **THEN** Group 被其子组件替换，子组件位置为画布绝对坐标

### Requirement: 画布与编辑器状态
store SHALL 维护画布样式（尺寸/缩放/颜色/透明度/背景/字号）、编辑模式、深色模式（切换时更新画布背景并持久化到 localStorage）、缩放记忆（lastScale）、区域选择状态、右键菜单状态（显示开关与位置）与编辑器 DOM 引用。

#### Scenario: 切换深色模式
- **WHEN** 调用 toggleDarkMode(true)
- **THEN** 画布背景变为深色值且 isDarkMode 被写入 localStorage
