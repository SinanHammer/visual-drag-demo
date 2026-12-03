import BaseCommand from '../BaseCommand'

/**
 * 旋转组件命令 - 旋转组件角度
 * 支持撤销和重做，支持命令合并
 */
class RotateCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'rotate'
        this.componentId = options.componentId  // 组件 ID
        this.prevRotate = options.prevRotate   // 旋转前的角度
        this.newRotate = options.newRotate     // 旋转后的角度
        this.description = options.description || '旋转组件'
    }

    /**
   * 执行旋转 - 应用新的角度
   */
    async execute() {
        const store = await this._getStore()
        store.updateComponentStyle(this.componentId, { rotate: this.newRotate })
    }

    /**
   * 撤销旋转 - 恢复原来的角度
   */
    async undo() {
        const store = await this._getStore()
        store.updateComponentStyle(this.componentId, { rotate: this.prevRotate })
    }

    /**
   * 判断是否可以与另一个旋转命令合并
   * @param other - 另一个命令
   * @returns 是否可以合并
   */
    canMerge(other) {
        if (!(other instanceof RotateCommand)) {
            return false
        }
        return other.componentId === this.componentId
    }

    /**
   * 合并命令 - 更新最终角度
   * @param other - 要合并的命令
   * @returns 合并后的命令
   */
    merge(other) {
        this.newRotate = other.newRotate
        return this
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default RotateCommand