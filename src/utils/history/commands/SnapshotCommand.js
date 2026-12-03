import { applyPatches } from 'immer'
import BaseCommand from '../BaseCommand'

class SnapshotCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'snapshot'
        this.patches = options.patches || []
        this.inversePatches = options.inversePatches || []
        this.description = options.description || '状态变更'
        this._recipe = options.recipe || null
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
        if (!(other instanceof SnapshotCommand)) {
            return false
        }
        const timeDiff = Date.now() - this.timestamp
        return timeDiff < 1000 && this.description === other.description
    }

    merge(other) {
        this.patches = [...this.patches, ...other.patches]
        this.inversePatches = [...other.inversePatches, ...this.inversePatches]
        this.timestamp = Date.now()
        return this
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default SnapshotCommand
