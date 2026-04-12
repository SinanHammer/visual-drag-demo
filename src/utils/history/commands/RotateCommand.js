import BaseCommand from '../BaseCommand'

class RotateCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.type = 'rotate'
    this.componentId = options.componentId
    this.prevRotate = options.prevRotate
    this.newRotate = options.newRotate
    this.description = options.description || '旋转组件'
  }

  execute() {
    const store = this._getStore()
    store.updateComponentStyle(this.componentId, { rotate: this.newRotate })
  }

  undo() {
    const store = this._getStore()
    store.updateComponentStyle(this.componentId, { rotate: this.prevRotate })
  }

  canMerge(other) {
    if (!(other instanceof RotateCommand)) {
      return false
    }
    return other.componentId === this.componentId
  }

  merge(other) {
    this.newRotate = other.newRotate
    return this
  }

  _getStore() {
    const { useMainStore } = require('@/store')
    return useMainStore()
  }
}

export default RotateCommand
