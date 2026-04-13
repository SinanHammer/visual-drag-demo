import { nanoid } from 'nanoid'

/**
 * 生成唯一ID - 主要用于 Vue 的 diff 算法，为每个元素创建独一无二的ID
 * @returns 唯一的 nanoid 字符串
 */
export default function generateID() {
    return nanoid()
}