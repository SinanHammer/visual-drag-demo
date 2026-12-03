import BaseCommand from '../BaseCommand'

/**
 * 移动组件命令 - 移动组件位置
 * 支持撤销和重做，支持命令合并（连续移动只保留最后位置）
 */
class MoveCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'move'
        this.componentId = options.componentId  // 组件 ID
        this.prevPosition = {                  // 移动前的位置
            top: options.prevTop,
            left: options.prevLeft,
        }
        this.newPosition = {                  // 移动后的位置
            top: options.newTop,
            left: options.newLeft,
        }
        this.description = options.description || '移动组件'
    }

    /**
   * 执行移动 - 将组件移动到新位置
   */
    async execute() {
        const store = await this._getStore()
        store.updateComponentPosition(this.componentId, this.newPosition)
    }

    /**
   * 撤销移动 - 将组件移回原位置
   */
    async undo() {
        const store = await this._getStore()
        store.updateComponentPosition(this.componentId, this.prevPosition)
    }

    /**
   * 判断是否可以与另一个移动命令合并
   * 只有同一组件的连续移动才能合并
   * @param other - 另一个命令
   * @returns 是否可以合并
   */
    canMerge(other) {
        if (!(other instanceof MoveCommand)) {
            return false
        }
        return other.componentId === this.componentId
    }

    /**
   * 合并命令 - 更新最终位置
   * @param other - 要合并的命令
   * @returns 合并后的命令
   */
    merge(other) {
        this.newPosition = { ...other.newPosition }
        return this
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default MoveCommand