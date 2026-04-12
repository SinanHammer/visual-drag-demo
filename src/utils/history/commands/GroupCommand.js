import BaseCommand from '../BaseCommand'
import { deepCopy } from '@/utils/utils'
import generateID from '@/utils/generateID'

class GroupCommand extends BaseCommand {
  constructor(options) {
    super(options)
    this.type = 'group'
    this.mode = options.mode
    this.groupComponent = options.groupComponent ? deepCopy(options.groupComponent) : null
    this.subComponents = options.subComponents ? deepCopy(options.subComponents) : []
    this.subComponentIndices = options.subComponentIndices || []
    this.groupId = options.groupId
    this.description = options.description || (this.mode === 'compose' ? '组合组件' : '拆分组件')
  }

  execute() {
    const store = this._getStore()
    if (this.mode === 'compose') {
      this._executeCompose(store)
    } else {
      this._executeDecompose(store)
    }
  }

  _executeCompose(store) {
    if (!this.groupComponent) return
    
    const group = deepCopy(this.groupComponent)
    if (!group.id) {
      group.id = generateID()
    }
    this.groupId = group.id
    
    this.subComponentIndices.forEach(index => {
      store.deleteComponentByIndex(index)
    })
    
    store.addComponent({ component: group })
  }

  _executeDecompose(store) {
    if (!this.groupId) return
    
    store.deleteComponentById(this.groupId)
    
    this.subComponents.forEach(component => {
      store.addComponent({ component: deepCopy(component) })
    })
  }

  undo() {
    const store = this._getStore()
    if (this.mode === 'compose') {
      this._undoCompose(store)
    } else {
      this._undoDecompose(store)
    }
  }

  _undoCompose(store) {
    store.deleteComponentById(this.groupId)
    
    this.subComponents.forEach((component, i) => {
      const restored = deepCopy(component)
      store.addComponentAtIndex({ component: restored, index: this.subComponentIndices[i] })
    })
  }

  _undoDecompose(store) {
    this.subComponents.forEach(() => {
      const lastComponent = store.componentData[store.componentData.length - 1]
      if (lastComponent) {
        store.deleteComponentById(lastComponent.id)
      }
    })
    
    if (this.groupComponent) {
      store.addComponent({ component: deepCopy(this.groupComponent) })
    }
  }

  _getStore() {
    const { useMainStore } = require('@/store')
    return useMainStore()
  }
}

export default GroupCommand
