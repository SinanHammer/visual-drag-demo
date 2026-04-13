// 动画相关类型定义 - 定义编辑器中动画配置的数据结构

export type AnimationCategory = '进入' | '强调' | '退出'

export interface AnimationItem {
  label: string
  value: string
  pending: boolean
  animationTime: number
}

export interface AnimationCategoryGroup {
  label: AnimationCategory
  children: AnimationItem[]
}

export interface Animation {
  value: string
  label: string
  animationTime?: number
  pending?: boolean
}