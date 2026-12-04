// Store 状态管理相关类型定义 - 定义 Pinia Store 的状态和操作类型

import type { CanvasComponent, ComponentStyle } from './component'
import type { CanvasStyle, AreaData, CopyData } from './canvas'

export type EditMode = 'edit' | 'preview'

export interface MainStoreState {
  editMode: EditMode
  canvasStyleData: CanvasStyle
  isInEditor: boolean
  componentData: CanvasComponent[]
  curComponent: CanvasComponent | null
  curComponentIndex: number | null
  isClickComponent: boolean
  rightList: boolean
  isDarkMode: boolean
  lastScale: number
  snapshotData: CanvasComponent[][]
  snapshotIndex: number
  areaData: AreaData
  editor: HTMLElement | null
  menuTop: number
  menuLeft: number
  menuShow: boolean
  copyData: CopyData | null
  isCut: boolean
}

export interface SetCurComponentPayload {
  component: CanvasComponent | null
  index: number | null
}

export interface AddComponentPayload {
  component: CanvasComponent
  index?: number
}

export interface SetShapeStylePayload {
  top?: number
  left?: number
  width?: number
  height?: number
  rotate?: number
  padding?: number
}

export interface SetShapeSingleStylePayload {
  key: keyof ComponentStyle
  value: any
}

export interface AlterAnimationPayload {
  index: number
  data: Partial<import('./animation').Animation>
}

export interface AddEventPayload {
  event: import('./event').EventKey
  param: import('./event').EventParam
}

export interface ShowContextMenuPayload {
  top: number
  left: number
}