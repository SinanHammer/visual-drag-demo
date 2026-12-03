import BaseCommand from '../BaseCommand'
import { deepCopy } from '@/utils/utils'
import generateID from '@/utils/generateID'

/**
 * 添加组件命令 - 添加组件到画布
 * 支持撤销（删除添加的组件）和重做（重新添加）
 */
class AddCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'add'
        this.component = deepCopy(options.component)  // 要添加的组件数据
        this.index = options.index                    // 添加位置索引
        this.description = options.description || '添加组件'
        this._addedId = null                         // 实际添加后的组件 ID
    }

    /**
   * 执行添加命令 - 将组件添加到画布
   */
    async execute() {
        const store = await this._getStore()
        const componentToAdd = deepCopy(this.component)
    
        if (!componentToAdd.id) {
            componentToAdd.id = generateID()
        }
    
        this._addedId = componentToAdd.id
        store.addComponentAtIndex({ component: componentToAdd, index: this.index })
    }

    /**
   * 撤销添加 - 从画布删除刚才添加的组件
   */
    async undo() {
        const store = await this._getStore()
        const idToRemove = this._addedId || this.component.id
        store.deleteComponentById(idToRemove)
    }

    /**
   * 获取添加的组件 ID
   * @returns 组件 ID
   */
    getAddedComponentId() {
        return this._addedId || this.component.id
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default AddCommand