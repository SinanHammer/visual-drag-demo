class ComponentStateManager {
    constructor() {
        this.componentStates = new Map()
        this.activeComponentId = null
    }

    getOrCreateState(componentId, initialStyle) {
        if (!this.componentStates.has(componentId)) {
            this.componentStates.set(componentId, {
                style: { ...initialStyle },
                isDirty: false,
                lastUpdateTime: 0
            })
        }
        return this.componentStates.get(componentId)
    }

    updatePosition(componentId, position) {
        const state = this.componentStates.get(componentId)
        if (state) {
            if (position.top !== undefined) state.style.top = position.top
            if (position.left !== undefined) state.style.left = position.left
            state.isDirty = true
            state.lastUpdateTime = performance.now()
        }
    }

    updateStyle(componentId, styleUpdates) {
        const state = this.componentStates.get(componentId)
        if (state) {
            Object.assign(state.style, styleUpdates)
            state.isDirty = true
            state.lastUpdateTime = performance.now()
        }
    }

    getState(componentId) {
        return this.componentStates.get(componentId)?.style
    }

    syncToStore(componentId, storeUpdateFn) {
        const state = this.componentStates.get(componentId)
        if (state && state.isDirty) {
            storeUpdateFn(state.style)
            state.isDirty = false
        }
    }

    removeState(componentId) {
        this.componentStates.delete(componentId)
        if (this.activeComponentId === componentId) {
            this.activeComponentId = null
        }
    }

    setActiveComponent(componentId) {
        this.activeComponentId = componentId
    }

    getActiveState() {
        if (this.activeComponentId) {
            return this.getState(this.activeComponentId)
        }
        return null
    }

    hasLocalState(componentId) {
        return this.componentStates.has(componentId)
    }

    clearAll() {
        this.componentStates.clear()
        this.activeComponentId = null
    }
}

export default new ComponentStateManager()
