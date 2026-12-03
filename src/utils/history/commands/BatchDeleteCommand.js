import { produceWithPatches, applyPatches } from 'immer'
import BaseCommand from '../BaseCommand'

/**
 * 批量删除命令 - 一次删除多个组件
 * 使用增量快照（patches）存储变化，优化内存占用
 */
class BatchDeleteCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'batchDelete'
        this.patches = options.patches || []
        this.inversePatches = options.inversePatches || []
        this.description = options.description || '批量删除组件'
    }

    async execute() {
        const store = await this._getStore()
        if (this.patches.length > 0) {
            const newState = applyPatches(store.componentData, this.patches)
            store.setComponentData(newState)
        }
    }

    async undo() {
        const store = await this._getStore()
        if (this.inversePatches.length > 0) {
            const newState = applyPatches(store.componentData, this.inversePatches)
            store.setComponentData(newState)
        }
    }

    async redo() {
        return this.execute()
    }

    canMerge(other) {
        return false
    }

    static create(componentData, componentIds) {
        const [nextState, patches, inversePatches] = produceWithPatches(
            componentData,
            draft => {
                componentIds.forEach(id => {
                    const idx = draft.findIndex(c => c.id === id)
                    if (idx !== -1) {
                        draft.splice(idx, 1)
                    }
                })
            },
        )
    
        return {
            command: new BatchDeleteCommand({ patches, inversePatches }),
            nextState,
        }
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default BatchDeleteCommand
