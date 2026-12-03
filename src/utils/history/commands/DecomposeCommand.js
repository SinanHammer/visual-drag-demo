import { produceWithPatches, applyPatches } from 'immer'
import BaseCommand from '../BaseCommand'

/**
 * 解组组件命令 - 将组合组件拆分为多个独立组件
 * 使用增量快照（patches）存储变化，优化内存占用
 */
class DecomposeCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'decompose'
        this.patches = options.patches || []
        this.inversePatches = options.inversePatches || []
        this.description = options.description || '解组组件'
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

    static create(componentData, groupId, decomposedComponents) {
        const [nextState, patches, inversePatches] = produceWithPatches(
            componentData,
            draft => {
                const idx = draft.findIndex(c => c.id === groupId)
                if (idx !== -1) {
                    draft.splice(idx, 1)
                    decomposedComponents.forEach(comp => {
                        draft.push(comp)
                    })
                }
            },
        )
    
        return {
            command: new DecomposeCommand({ patches, inversePatches }),
            nextState,
        }
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default DecomposeCommand
