import BaseCommand from '../BaseCommand'

class MoveCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.type = 'move'
    this.componentId = options.componentId
    this.prevPosition = {
      top: options.prevTop,
      left: options.prevLeft,
    }
    this.newPosition = {
      top: options.newTop,
      left: options.newLeft,
    }
    this.description = options.description || '移动组件'
  }

  execute() {
    const store = this._getStore()
    store.updateComponentPosition(this.componentId, this.newPosition)
  }

  undo() {
    const store = this._getStore()
    store.updateComponentPosition(this.componentId, this.prevPosition)
  }

  canMerge(other) {
    if (!(other instanceof MoveCommand)) {
      return false
    }
    return other.componentId === this.componentId
  }

  merge(other) {
    this.newPosition = { ...other.newPosition }
    return this
  }

  _getStore() {
    const { useMainStore } = require('@/store')
    return useMainStore()
  }
}

export default MoveCommand
