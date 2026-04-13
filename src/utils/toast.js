import { ElMessage } from 'element-plus'

/**
 * 轻提示函数 - 使用 Element Plus 的 Message 组件显示提示信息
 * @param message - 提示文本内容
 * @param type - 提示类型 ('error' | 'success' | 'warning' | 'info')
 * @param duration - 显示时长，默认 1500 毫秒
 */
export default function toast(message = '', type = 'error', duration = 1500) {
    ElMessage({
        message,
        type,
        duration,
    })
}