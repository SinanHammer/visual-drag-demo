import { produceWithPatches, enablePatches, applyPatches } from 'immer'

enablePatches()

class SnapshotManager {
    constructor() {
        this.snapshots = new Map()
    }

    createIncrementalSnapshot(prevState, nextState) {
        const [_, patches, inversePatches] = produceWithPatches(prevState, draft => {
            Object.assign(draft, nextState)
        })
        return { patches, inversePatches }
    }

    createSnapshotFromRecipe(state, recipe) {
        const [nextState, patches, inversePatches] = produceWithPatches(state, recipe)
        return { nextState, patches, inversePatches }
    }

    applySnapshot(state, patches) {
        return applyPatches(state, patches)
    }

    createSnapshot(component, changedFields) {
        if (!component || !changedFields || changedFields.length === 0) {
            return null
        }

        const snapshot = {}
        changedFields.forEach(field => {
            const value = this.getValueByPath(component, field)
            snapshot[field] = this.deepCopy(value)
        })
        return snapshot
    }

    applyLegacySnapshot(component, snapshot) {
        if (!component || !snapshot) {
            return
        }

        Object.keys(snapshot).forEach(field => {
            this.setValueByPath(component, field, snapshot[field])
        })
    }

    getValueByPath(obj, path) {
        if (!path) return obj
    
        const keys = path.split('.')
        let result = obj
    
        for (const key of keys) {
            if (result === null || result === undefined) {
                return undefined
            }
            result = result[key]
        }
        return result
    }

    setValueByPath(obj, path, value) {
        if (!path) return

        const keys = path.split('.')
        let current = obj

        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i]
            if (current[key] === null || current[key] === undefined) {
                current[key] = {}
            }
            current = current[key]
        }

        current[keys[keys.length - 1]] = value
    }

    deepCopy(data) {
        if (data === null || data === undefined) {
            return data
        }

        if (typeof data !== 'object') {
            return data
        }

        if (Array.isArray(data)) {
            return data.map(item => this.deepCopy(item))
        }

        const result = {}
        for (const key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                result[key] = this.deepCopy(data[key])
            }
        }
        return result
    }

    clear() {
        this.snapshots.clear()
    }
}

export default SnapshotManager
