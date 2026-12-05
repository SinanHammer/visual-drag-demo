// 组件操作域：增删改查 10 个 action（均经 recordSnapshot 记录历史）
export function useComponentActions({ componentData, curComponent, curComponentIndex, recordSnapshot }) {
    const addComponent = ({ component, index }) => {
        recordSnapshot(draft => {
            if (index !== undefined) {
                draft.splice(index, 0, component)
            } else {
                draft.push(component)
            }
        }, '添加组件')
    }

    const deleteComponent = (index) => {
        if (index === undefined) {
            index = curComponentIndex.value
        }

        if (index == curComponentIndex.value) {
            curComponentIndex.value = null
            curComponent.value = null
        }

        if (/\d/.test(index)) {
            recordSnapshot(draft => {
                draft.splice(index, 1)
            }, '删除组件')
        }
    }

    const updateComponentPosition = (componentId, position) => {
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === componentId)
            if (component) {
                if (position.top !== undefined) component.style.top = Math.round(position.top)
                if (position.left !== undefined) component.style.left = Math.round(position.left)
            }
        }, '移动组件')
    }

    const updateComponentStyle = (componentId, style) => {
        recordSnapshot(draft => {
            const component = draft.find(c => c.id === componentId)
            if (component) {
                Object.keys(style).forEach(key => {
                    if (style[key] !== undefined) {
                        component.style[key] = Math.round(style[key])
                    }
                })
            }
        }, '修改样式')
    }

    const getComponentById = (componentId) => {
        return componentData.value.find(c => c.id === componentId)
    }

    const getComponentIndexById = (componentId) => {
        return componentData.value.findIndex(c => c.id === componentId)
    }

    const deleteComponentById = (componentId) => {
        const index = componentData.value.findIndex(c => c.id === componentId)
        if (index !== -1) {
            recordSnapshot(draft => {
                const idx = draft.findIndex(c => c.id === componentId)
                if (idx !== -1) {
                    draft.splice(idx, 1)
                }
            }, '删除组件')
            if (curComponent.value && curComponent.value.id === componentId) {
                curComponent.value = null
                curComponentIndex.value = null
            }
        }
    }

    const deleteComponentByIndex = (index) => {
        if (index >= 0 && index < componentData.value.length) {
            recordSnapshot(draft => {
                draft.splice(index, 1)
            }, '删除组件')
            if (curComponentIndex.value === index) {
                curComponent.value = null
                curComponentIndex.value = null
            } else if (curComponentIndex.value > index) {
                curComponentIndex.value--
            }
        }
    }

    const addComponentAtIndex = ({ component, index }) => {
        recordSnapshot(draft => {
            if (index !== undefined && index >= 0) {
                draft.splice(index, 0, component)
            } else {
                draft.push(component)
            }
        }, '添加组件')
    }

    const setComponentIndex = (componentId, newIndex) => {
        const currentIndex = componentData.value.findIndex(c => c.id === componentId)
        if (currentIndex !== -1 && newIndex >= 0 && newIndex < componentData.value.length) {
            recordSnapshot(draft => {
                const idx = draft.findIndex(c => c.id === componentId)
                if (idx !== -1) {
                    const [comp] = draft.splice(idx, 1)
                    draft.splice(newIndex, 0, comp)
                }
            }, '调整层级')
            if (curComponent.value && curComponent.value.id === componentId) {
                curComponentIndex.value = newIndex
            }
        }
    }

    return {
        addComponent,
        deleteComponent,
        updateComponentPosition,
        updateComponentStyle,
        getComponentById,
        getComponentIndexById,
        deleteComponentById,
        deleteComponentByIndex,
        addComponentAtIndex,
        setComponentIndex,
    }
}
