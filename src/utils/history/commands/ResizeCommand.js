import BaseCommand from '../BaseCommand'

class ResizeCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.type = 'resize'
    this.componentId = options.componentId
    this.prevStyle = {
      width: options.prevWidth,
      height: options.prevHeight,
      top: options.prevTop,
      left: options.prevLeft,
    }
    this.newStyle = {
      width: options.newWidth,
      height: options.newHeight,
      top: options.newTop,
      left: options.newLeft,
    }
    this.description = options.description || '调整组件大小'
  }

  execute() {
    const store = this._getStore()
    store.updateComponentStyle(this.componentId, this.newStyle)
  }

  undo() {
    const store = this._getStore()
    store.updateComponentStyle(this.componentId, this.prevStyle)
  }

  canMerge(other) {
    if (!(other instanceof ResizeCommand)) {
      return false
    }
    return other.componentId === this.componentId
  }

  merge(other) {
    this.newStyle = { ...other.newStyle }
    return this
  }

  _getStore() {
    const { useMainStore } = require('@/store')
    return useMainStore()
  }
}

export default ResizeCommand
