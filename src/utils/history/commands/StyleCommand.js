import BaseCommand from '../BaseCommand'

/**
 * 样式命令 - 修改组件样式
 * 支持撤销和重做，支持命令合并（短时间内对同一组件的样式修改合并为一条）
 */
class StyleCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'style'
        this.componentId = options.componentId  // 组件 ID
        this.prevStyle = { ...options.prevStyle }  // 修改前的样式
        this.newStyle = { ...options.newStyle }    // 修改后的样式
        this.description = options.description || '修改组件样式'
    }

    /**
   * 执行样式修改
   */
    async execute() {
        const store = await this._getStore()
        store.updateComponentStyle(this.componentId, this.newStyle)
    }

    /**
   * 撤销样式修改
   */
    async undo() {
        const store = await this._getStore()
        store.updateComponentStyle(this.componentId, this.prevStyle)
    }

    /**
   * 判断是否可以与另一个样式命令合并
   * 只有同一组件且在1秒内的样式修改才能合并
   * @param other - 另一个命令
   * @returns 是否可以合并
   */
    canMerge(other) {
        if (!(other instanceof StyleCommand)) {
            return false
        }
        if (other.componentId !== this.componentId) {
            return false
        }
        const now = Date.now()
        const timeDiff = now - this.timestamp
        return timeDiff < 1000
    }

    /**
   * 合并命令 - 合并样式修改
   * @param other - 要合并的命令
   * @returns 合并后的命令
   */
    merge(other) {
        Object.assign(this.newStyle, other.newStyle)
        return this
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default StyleCommand