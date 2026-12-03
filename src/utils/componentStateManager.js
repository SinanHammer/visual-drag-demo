/**
 * 组件状态管理器 - 管理编辑器中组件的实时状态
 * 用于优化拖拽性能，通过本地状态缓存减少 Vue 响应式更新的频率
 */
class ComponentStateManager {
    constructor() {
        this.componentStates = new Map()  // 存储各组件状态的 Map
        this.activeComponentId = null      // 当前激活的组件 ID
    }

    /**
     * 获取或创建组件状态
     * @param componentId - 组件唯一 ID
     * @param initialStyle - 初始样式对象
     * @returns 组件状态对象
     */
    getOrCreateState(componentId, initialStyle) {
        if (!this.componentStates.has(componentId)) {
            this.componentStates.set(componentId, {
                style: {
                    top: initialStyle.top,
                    left: initialStyle.left,
                    width: initialStyle.width,
                    height: initialStyle.height,
                    rotate: initialStyle.rotate,
                    opacity: initialStyle.opacity,
                },
                isDirty: false,
                lastUpdateTime: 0,
            })
        }
        return this.componentStates.get(componentId)
    }

    /**
     * 更新组件位置
     * @param componentId - 组件 ID
     * @param position - 新位置 {top, left}
     */
    updatePosition(componentId, position) {
        const state = this.componentStates.get(componentId)
        if (state) {
            if (position.top !== undefined) state.style.top = position.top
            if (position.left !== undefined) state.style.left = position.left
            state.isDirty = true
            state.lastUpdateTime = performance.now()
        }
    }

    /**
     * 更新组件样式
     * @param componentId - 组件 ID
     * @param styleUpdates - 样式更新对象
     */
    updateStyle(componentId, styleUpdates) {
        const state = this.componentStates.get(componentId)
        if (state) {
            Object.assign(state.style, styleUpdates)
            state.isDirty = true
            state.lastUpdateTime = performance.now()
        }
    }

    /**
     * 获取组件状态
     * @param componentId - 组件 ID
     * @returns 组件样式对象或 undefined
     */
    getState(componentId) {
        return this.componentStates.get(componentId)?.style
    }

    /**
     * 同步状态到 store - 仅同步已修改的状态
     * @param componentId - 组件 ID
     * @param storeUpdateFn - store 更新函数
     */
    syncToStore(componentId, storeUpdateFn) {
        const state = this.componentStates.get(componentId)
        if (state && state.isDirty) {
            storeUpdateFn(state.style)
            state.isDirty = false
        }
    }

    /**
     * 移除组件状态
     * @param componentId - 组件 ID
     */
    removeState(componentId) {
        this.componentStates.delete(componentId)
        if (this.activeComponentId === componentId) {
            this.activeComponentId = null
        }
    }

    /**
     * 设置当前激活的组件
     * @param componentId - 组件 ID
     */
    setActiveComponent(componentId) {
        this.activeComponentId = componentId
    }

    /**
     * 获取当前激活组件的状态
     * @returns 激活组件的样式对象或 null
     */
    getActiveState() {
        if (this.activeComponentId) {
            return this.getState(this.activeComponentId)
        }
        return null
    }

    /**
     * 检查组件是否有本地状态
     * @param componentId - 组件 ID
     * @returns 是否存在
     */
    hasLocalState(componentId) {
        return this.componentStates.has(componentId)
    }

    /**
     * 清除所有状态
     */
    clearAll() {
        this.componentStates.clear()
        this.activeComponentId = null
    }
}

export default new ComponentStateManager()