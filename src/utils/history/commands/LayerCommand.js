import BaseCommand from '../BaseCommand'

/**
 * 图层命令 - 调整组件的层级（上移、下移、置顶、置底）
 * 支持撤销和重做
 */
class LayerCommand extends BaseCommand {
    constructor(options) {
        super(options)
        this.type = 'layer'
        this.componentId = options.componentId  // 组件 ID
        this.action = options.action           // 操作类型：up/down/top/bottom
        this.prevIndex = options.prevIndex     // 调整前的索引
        this.newIndex = options.newIndex       // 调整后的索引
        this.description = options.description || this._getDefaultDescription()
    }

    /**
   * 获取默认描述
   * @returns 操作描述
   */
    _getDefaultDescription() {
        const descriptions = {
            up: '上移组件',
            down: '下移组件',
            top: '置顶组件',
            bottom: '置底组件',
        }
        return descriptions[this.action] || '调整组件层级'
    }

    /**
   * 执行图层调整
   */
    async execute() {
        const store = await this._getStore()
        store.setComponentIndex(this.componentId, this.newIndex)
    }

    /**
   * 撤销图层调整
   */
    async undo() {
        const store = await this._getStore()
        store.setComponentIndex(this.componentId, this.prevIndex)
    }

    async _getStore() {
        const { useMainStore } = await import('@/store')
        return useMainStore()
    }
}

export default LayerCommand