// 画布相关类型定义 - 定义编辑器和画布状态的数据结构

import type { CanvasComponent } from './component'

export interface CanvasStyle {
  width: number
  height: number
  scale: number
  color: string
  opacity: number
  background: string
  fontSize: number
}

export interface AreaData {
  style: {
    top: number
    left: number
    width: number
    height: number
  }
  components: CanvasComponent[]
}

export interface CopyData {
  data: CanvasComponent
  index: number
}

export interface EditorRect {
  top: number
  left: number
  width: number
  height: number
}