// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { sanitizeHtml } from '../sanitizeHtml.js'

describe('sanitizeHtml', () => {
    it('剥离 <script> 标签及内容', () => {
        expect(sanitizeHtml('hello<script>alert(1)</script>')).toBe('hello')
    })

    it('剥离事件属性（onerror 等）', () => {
        expect(sanitizeHtml('<img src="x" onerror="alert(1)">')).not.toContain('onerror')
        expect(sanitizeHtml('<span onclick="alert(1)">a</span>')).not.toContain('onclick')
    })

    it('剥离 javascript: 协议', () => {
        expect(sanitizeHtml('<a href="javascript:alert(1)">a</a>')).not.toContain('javascript:')
    })

    it('保留白名单标签与内联样式', () => {
        const html = '<b>粗体</b><span style="color: red;">红字</span>'
        expect(sanitizeHtml(html)).toContain('<b>粗体</b>')
        expect(sanitizeHtml(html)).toContain('color: red')
    })

    it('空值与非字符串输入原样返回', () => {
        expect(sanitizeHtml('')).toBe('')
        expect(sanitizeHtml(null)).toBe(null)
        expect(sanitizeHtml(undefined)).toBe(undefined)
        expect(sanitizeHtml(123)).toBe(123)
    })
})
