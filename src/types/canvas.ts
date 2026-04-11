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
  components: import('./component').CanvasComponent[]
}

export interface CopyData {
  data: import('./component').CanvasComponent
  index: number
}

export interface EditorRect {
  top: number
  left: number
  width: number
  height: number
}
