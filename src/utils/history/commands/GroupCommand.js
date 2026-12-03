import BaseCommand from '../BaseCommand'
import { deepCopy } from '@/utils/utils'
import generateID from '@/utils/generateID'

/**
 * 分组命令 - 组合或拆分组件分组
 * 支持撤销和重做
 */
class GroupCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'group'
        this.mode = options.mode  // 'compose' 组合 或 'decompose' 拆分
        this.groupComponent = options.groupComponent ? deepCopy(options.groupComponent) : null
        this.subComponents = options.subComponents ? deepCopy(options.subComponents) : []
        this.subComponentIndices = options.subComponentIndices || []
        this.groupId = options.groupId
        this.description = options.description || (this.mode === 'compose' ? '组合组件' : '拆分组件')
    }

    /**
   * 执行命令 - 根据模式执行组合或拆分
   */
    async execute() {
        const store = await this._getStore()
        if (this.mode === 'compose') {
            this._executeCompose(store)
        } else {
            this._executeDecompose(store)
        }
    }

    /**
   * 执行组合操作
   * @param store - Pinia store
   */
    _executeCompose(store) {
        if (!this.groupComponent) return
    
        const group = deepCopy(this.groupComponent)
        if (!group.id) {
            group.id = generateID()
        }
        this.groupId = group.id
    
        // 删除被组合的子组件
        this.subComponentIndices.forEach(index => {
            store.deleteComponentByIndex(index)
        })
    
        // 添加分组组件
        store.addComponent({ component: group })
    }

    /**
   * 执行拆分操作
   * @param store - Pinia store
   */
    _executeDecompose(store) {
        if (!this.groupId) return
    
        // 删除分组
        store.deleteComponentById(this.groupId)
    
        // 恢复子组件
        this.subComponents.forEach(component => {
            store.addComponent({ component: deepCopy(component) })
        })
    }

    /**
   * 撤销命令 - 执行相反操作
   */
    async undo() {
        const store = await this._getStore()
        if (this.mode === 'compose') {
            this._executeDecompose(store)
        } else {
            this._executeCompose(store)
        }
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default GroupCommand