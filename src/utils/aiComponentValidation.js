import { intelligentJSONExtract } from './jsonRepair.js'
import { validateComponentData } from '../schemas/component.schema.js'
import {
    validateComponentsAgainstExisting,
    validateRequiredFields,
} from './componentValidator.js'

/**
 * Parse and validate model output before it is allowed into the canvas.
 * This stays independent from the HTTP server so it can be regression-tested
 * without an API key or a live model provider.
 */
export function parseAndValidateComponents(content, options = {}) {
    const parsed = intelligentJSONExtract(content)
    if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('AI 响应必须是非空组件数组')
    }

    const idFactory = options.idFactory || ((index) => `ai-${Date.now()}-${index}`)
    const components = parsed.map((component, index) => ({
        ...component,
        id: component.id || idFactory(index),
    }))
    const result = validateComponentData(components, options.canvas || { width: 1200, height: 740 })
    if (!result.valid) {
        throw new Error(`生成组件校验失败: ${result.errors.join('; ')}`)
    }
    const canvas = options.canvas || { width: 1200, height: 740 }
    const semanticErrors = components.flatMap((component, index) => {
        const required = validateRequiredFields(component)
        return required.isValid ? [] : required.errors.map((error) => `组件[${index}] ${error}`)
    })
    const geometryErrors = validateComponentsAgainstExisting(components, [], canvas, 20)
        .flatMap((item) => item.isValid ? [] : item.errors.map((error) => `组件[${item.index}] ${error}`))
    const allErrors = [...semanticErrors, ...geometryErrors]
    if (allErrors.length > 0) {
        throw new Error(`生成组件语义校验失败: ${allErrors.join('; ')}`)
    }
    return components
}
