import BaseCommand from '../BaseCommand'

class LayerCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.type = 'layer'
    this.componentId = options.componentId
    this.action = options.action
    this.prevIndex = options.prevIndex
    this.newIndex = options.newIndex
    this.description = options.description || this._getDefaultDescription()
  }

  _getDefaultDescription() {
    const descriptions = {
      up: '上移组件',
      down: '下移组件',
      top: '置顶组件',
      bottom: '置底组件',
    }
    return descriptions[this.action] || '调整组件层级'
  }

  execute() {
    const store = this._getStore()
    store.setComponentIndex(this.componentId, this.newIndex)
  }

  undo() {
    const store = this._getStore()
    store.setComponentIndex(this.componentId, this.prevIndex)
  }

  _getStore() {
    const { useMainStore } = require('@/store')
    return useMainStore()
  }
}

export default LayerCommand
