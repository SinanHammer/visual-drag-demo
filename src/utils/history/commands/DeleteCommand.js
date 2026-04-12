import BaseCommand from '../BaseCommand'
import { deepCopy } from '@/utils/utils'

class DeleteCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.type = 'delete'
    this.componentId = options.componentId
    this.component = deepCopy(options.component)
    this.index = options.index
    this.description = options.description || '删除组件'
  }

  execute() {
    const store = this._getStore()
    store.deleteComponentById(this.componentId)
  }

  undo() {
    const store = this._getStore()
    const componentToRestore = deepCopy(this.component)
    store.addComponentAtIndex({ component: componentToRestore, index: this.index })
  }

  _getStore() {
    const { useMainStore } = require('@/store')
    return useMainStore()
  }
}

export default DeleteCommand
