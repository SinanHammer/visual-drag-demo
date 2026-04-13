// 事件相关类型定义 - 定义编辑器中组件事件的数据结构

export type EventKey = 'redirect' | 'alert'

export interface EventParam {
  value: string
}

export interface EventConfig {
  key: EventKey
  label: string
  event: (param: string) => void
  param: string
}

export interface ComponentEvent {
  event: EventKey
  param: EventParam
}