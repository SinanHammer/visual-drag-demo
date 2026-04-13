// 组件相关类型定义 - 定义编辑器中组件的数据结构

import { EventParam } from "./event"

export interface ComponentStyle {
  left?: number
  top?: number
  width: number
  height: number
  rotate?: number
  opacity?: number
  fontSize?: number
  fontWeight?: number
  lineHeight?: string
  letterSpacing?: number
  textAlign?: string
  color?: string
  padding?: number
  borderWidth?: number
  borderColor?: string
  borderRadius?: string | number
  backgroundColor?: string
  borderStyle?: string
  verticalAlign?: string
}

export interface PicturePropValue {
  url: string
  flip: {
    horizontal: boolean
    vertical: boolean
  }
}

export interface TablePropValue {
  data: string[][]
  stripe: boolean
  thBold: boolean
}

export interface ChartPropValue {
  chart: string
  option: Record<string, any>
}

export interface RequestConfig {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data: any[]
  url: string
  series: boolean
  time: number
  paramType: string
  requestCount: number
}

export interface LinkageItem {
  id: string
  label: string
  event: string
  style: { key: string; value: string }[]
}

export interface LinkageConfig {
  duration: number
  data: LinkageItem[]
}

export type PropValue = string | PicturePropValue | TablePropValue | ChartPropValue | CanvasComponent[]

export interface CanvasComponent {
  id: string
  component: string
  label: string
  icon: string
  propValue?: PropValue
  style: ComponentStyle
  animations: Animation[]
  events: Record<string, EventParam>
  groupStyle: Record<string, any>
  isLock: boolean
  collapseName?: string
  linkage?: LinkageConfig
  request?: RequestConfig
  lastScale?: number
}

export interface ComponentTemplate {
  component: string
  label: string
  propValue?: PropValue
  icon: string
  request?: RequestConfig
  style: ComponentStyle
}