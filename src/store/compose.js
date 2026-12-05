import generateID from '@/utils/generateID'
import eventBus from '@/utils/eventBus'
import decomposeComponent from '@/utils/decomposeComponent'
import { commonStyle, commonAttr } from '@/custom-component/component-list'
import { createGroupStyle } from '@/utils/style'

// 组合/解组域：三处动态 import 命令类保留原样（ADR-0001）
export function useCompose({ componentData, curComponent, setCurComponent, executeCommand, areaData, editor }) {
    const compose = async () => {
        const components = []
        areaData.value.components.forEach(component => {
            if (component.component != 'Group') {
                components.push(component)
            } else {
                const parentStyle = { ...component.style }
                const subComponents = component.propValue
                const editorRect = editor.value.getBoundingClientRect()
                subComponents.forEach(comp => {
                    decomposeComponent(comp, editorRect, parentStyle)
                })
                components.push(...component.propValue)
            }
        })

        const groupComponent = {
            id: generateID(),
            component: 'Group',
            label: '组合',
            icon: 'zuhe',
            ...commonAttr,
            style: {
                ...commonStyle,
                ...areaData.value.style,
            },
            propValue: components,
        }

        createGroupStyle(groupComponent)

        const { ComposeCommand } = await import('@/utils/history')
        const { command, nextState } = await ComposeCommand.create(
            componentData.value,
            areaData.value.components,
            groupComponent,
        )
        componentData.value = nextState
        executeCommand(command)

        eventBus.emit('hideArea')

        setCurComponent({
            component: componentData.value[componentData.value.length - 1],
            index: componentData.value.length - 1,
        })

        areaData.value.components = []
    }

    const batchDeleteComponent = async (deleteData) => {
        const idsToDelete = deleteData.map(c => c.id)

        const { BatchDeleteCommand } = await import('@/utils/history')
        const { command, nextState } = BatchDeleteCommand.create(
            componentData.value,
            idsToDelete,
        )
        componentData.value = nextState
        executeCommand(command)
    }

    const decompose = async () => {
        if (!curComponent.value || curComponent.value.component !== 'Group') return

        const parentStyle = { ...curComponent.value.style }
        const components = curComponent.value.propValue
        const editorRect = editor.value.getBoundingClientRect()
        const groupId = curComponent.value.id

        const newComponents = []
        components.forEach(component => {
            decomposeComponent(component, editorRect, parentStyle)
            newComponents.push(component)
        })

        const { DecomposeCommand } = await import('@/utils/history')
        const { command, nextState } = DecomposeCommand.create(
            componentData.value,
            groupId,
            newComponents,
        )
        componentData.value = nextState
        executeCommand(command)
    }

    return {
        compose,
        batchDeleteComponent,
        decompose,
    }
}
