import BaseCommand from '../BaseCommand'
import { deepCopy } from '@/utils/utils'
import generateID from '@/utils/generateID'

class AddCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.type = 'add'
    this.component = deepCopy(options.component)
    this.index = options.index
    this.description = options.description || '添加组件'
    this._addedId = null
  }

  execute() {
    const store = this._getStore()
    const componentToAdd = deepCopy(this.component)
    
    if (!componentToAdd.id) {
      componentToAdd.id = generateID()
    }
    
    this._addedId = componentToAdd.id
    store.addComponentAtIndex({ component: componentToAdd, index: this.index })
  }

  undo() {
    const store = this._getStore()
    const idToRemove = this._addedId || this.component.id
    store.deleteComponentById(idToRemove)
  }

  getAddedComponentId() {
    return this._addedId || this.component.id
  }

  _getStore() {
    const { useMainStore } = require('@/store')
    return useMainStore()
  }
}

export default AddCommand
