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
