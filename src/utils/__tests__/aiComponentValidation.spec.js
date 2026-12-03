import { describe, it, expect } from 'vitest'
import { parseAndValidateComponents } from '../aiComponentValidation'

// fixture 与 scripts/ai-validation-smoke.mjs 保持一致
const validComponent = {
    component: 'VText',
    label: '标题',
    style: { left: 0, top: 0, width: 200, height: 60, rotate: 0 },
}

describe('aiComponentValidation', () => {
    it('合法组件数组文本：返回数组并用 idFactory 补齐缺省 id', () => {
        const result = parseAndValidateComponents(JSON.stringify([validComponent]), {
            idFactory: (i) => `t-${i}`,
        })
        expect(Array.isArray(result)).toBe(true)
        expect(result).toHaveLength(1)
        expect(result[0].id).toBe('t-0')
    })

    it('已有 id 的组件保留原 id', () => {
        const result = parseAndValidateComponents(
            JSON.stringify([{ ...validComponent, id: 'keep-me' }]),
            { idFactory: (i) => `t-${i}` },
        )
        expect(result[0].id).toBe('keep-me')
    })

    it('非数组内容 throw', () => {
        expect(() => parseAndValidateComponents(JSON.stringify({ component: 'VText' })))
        .toThrow('AI 响应必须是非空组件数组')
    })

    it('空数组命中语义守卫，抛 AI 响应必须是非空组件数组', () => {
        // 纯 JSON 文本走 intelligentJSONExtract 的直接解析快路径，
        // 空数组到达语义守卫层被 fail-closed 拒绝。
        expect(() => parseAndValidateComponents(JSON.stringify([])))
        .toThrow('AI 响应必须是非空组件数组')
    })

    it('未知组件类型 throw 生成组件校验失败', () => {
        expect(() => parseAndValidateComponents(JSON.stringify([{
            ...validComponent,
            component: 'Unknown',
        }]), { idFactory: () => 'invalid' })).toThrow('生成组件校验失败')
    })

    it('越出画布边界的组件 throw 生成组件语义校验失败', () => {
        expect(() => parseAndValidateComponents(JSON.stringify([{
            ...validComponent,
            label: '越界组件',
            style: { ...validComponent.style, top: 800 },
        }]), { idFactory: () => 'out-of-bounds' })).toThrow('生成组件语义校验失败')
    })
})
