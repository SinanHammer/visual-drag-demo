import BaseCommand from '../BaseCommand'

class StyleCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.type = 'style'
    this.componentId = options.componentId
    this.prevStyle = { ...options.prevStyle }
    this.newStyle = { ...options.newStyle }
    this.description = options.description || '修改组件样式'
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
    if (!(other instanceof StyleCommand)) {
      return false
    }
    if (other.componentId !== this.componentId) {
      return false
    }
    const now = Date.now()
    const timeDiff = now - this.timestamp
    return timeDiff < 1000
  }

  merge(other) {
    Object.assign(this.newStyle, other.newStyle)
    return this
  }

  _getStore() {
    const { useMainStore } = require('@/store')
    return useMainStore()
  }
}

export default StyleCommand
