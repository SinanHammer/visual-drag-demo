import BaseCommand from '../BaseCommand'
import { deepCopy } from '@/utils/utils'

/**
 * 删除组件命令 - 从画布删除组件
 * 支持撤销（恢复删除的组件）和重做（重新删除）
 */
class DeleteCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'delete'
        this.componentId = options.componentId  // 要删除的组件 ID
        this.component = deepCopy(options.component)  // 组件完整数据（用于恢复）
        this.index = options.index              // 删除前的索引位置（用于恢复）
        this.description = options.description || '删除组件'
    }

    /**
   * 执行删除命令 - 从画布删除组件
   */
    async execute() {
        const store = await this._getStore()
        store.deleteComponentById(this.componentId)
    }

    /**
   * 撤销删除 - 在原位置恢复被删除的组件
   */
    async undo() {
        const store = await this._getStore()
        const componentToRestore = deepCopy(this.component)
        store.addComponentAtIndex({ component: componentToRestore, index: this.index })
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default DeleteCommand