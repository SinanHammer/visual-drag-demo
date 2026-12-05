import DOMPurify from 'dompurify'

// 富文本净化：唯一信任边界。所有进入 store 的富文本与所有 v-html 渲染都必须经过这里。
export function sanitizeHtml(html) {
    if (!html || typeof html !== 'string') return html
    return DOMPurify.sanitize(html)
}
