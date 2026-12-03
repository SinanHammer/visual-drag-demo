import { produceWithPatches, applyPatches } from 'immer'
import BaseCommand from '../BaseCommand'

/**
 * 组合组件命令 - 将多个组件组合成一个组
 * 使用增量快照（patches）存储变化，优化内存占用
 */
class ComposeCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'compose'
        this.patches = options.patches || []
        this.inversePatches = options.inversePatches || []
        this.description = options.description || '组合组件'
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

    static async create(componentData, selectedComponents, groupComponent) {
        const idsToDelete = selectedComponents.map(c => c.id)
    
        const [nextState, patches, inversePatches] = produceWithPatches(
            componentData,
            draft => {
                idsToDelete.forEach(id => {
                    const idx = draft.findIndex(c => c.id === id)
                    if (idx !== -1) {
                        draft.splice(idx, 1)
                    }
                })
                draft.push(groupComponent)
            },
        )
    
        return {
            command: new ComposeCommand({ patches, inversePatches }),
            nextState,
        }
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default ComposeCommand
