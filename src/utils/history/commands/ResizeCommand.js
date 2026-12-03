import BaseCommand from '../BaseCommand'

/**
 * 调整组件大小命令 - 调整组件的宽高和位置
 * 支持撤销和重做，支持命令合并
 */
class ResizeCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'resize'
        this.componentId = options.componentId  // 组件 ID
        this.prevStyle = {                     // 调整前的样式
            width: options.prevWidth,
            height: options.prevHeight,
            top: options.prevTop,
            left: options.prevLeft,
        }
        this.newStyle = {                     // 调整后的样式
            width: options.newWidth,
            height: options.newHeight,
            top: options.newTop,
            left: options.newLeft,
        }
        this.description = options.description || '调整组件大小'
    }

    /**
   * 执行调整 - 应用新的尺寸
   */
    async execute() {
        const store = await this._getStore()
        store.updateComponentStyle(this.componentId, this.newStyle)
    }

    /**
   * 撤销调整 - 恢复原来的尺寸
   */
    async undo() {
        const store = await this._getStore()
        store.updateComponentStyle(this.componentId, this.prevStyle)
    }

    /**
   * 判断是否可以与另一个调整大小命令合并
   * @param other - 另一个命令
   * @returns 是否可以合并
   */
    canMerge(other) {
        if (!(other instanceof ResizeCommand)) {
            return false
        }
        return other.componentId === this.componentId
    }

    /**
   * 合并命令 - 更新最终样式
   * @param other - 要合并的命令
   * @returns 合并后的命令
   */
    merge(other) {
        this.newStyle = { ...other.newStyle }
        return this
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default ResizeCommand