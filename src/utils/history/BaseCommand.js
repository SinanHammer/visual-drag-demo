import generateID from '@/utils/generateID'

/**
 * 命令基类 - 所有操作命令的父类
 * 实现命令模式，支持操作的执行、撤销、重做以及命令合并
 */
class BaseCommand {
    constructor(options = {}) {
        this.id = generateID()                    // 命令唯一 ID
        this.timestamp = Date.now()               // 命令创建时间戳
        this.description = options.description || ''  // 命令描述
        this.type = options.type || 'base'        // 命令类型
    }

    /**
   * 执行命令 - 子类必须实现
   */
    execute() {
        throw new Error('execute must be implemented')
    }

    /**
   * 撤销命令 - 子类必须实现
   */
    undo() {
        throw new Error('undo must be implemented')
    }

    /**
   * 重做命令 - 默认执行 execute
   */
    async redo() {
        return await this.execute()
    }

    /**
   * 判断是否可以与另一个命令合并 - 用于优化连续操作
   * @param other - 另一个命令
   * @returns 是否可以合并
   */
    canMerge(other) {
        return false
    }

    /**
   * 合并命令 - 默认返回自身
   * @param other - 要合并的命令
   * @returns 合并后的命令
   */
    merge(other) {
        return this
    }

    /**
   * 获取命令信息
   * @returns 命令信息对象
   */
    getInfo() {
        return {
            id: this.id,
            type: this.type,
            description: this.description,
            timestamp: this.timestamp,
        }
    }
}

export default BaseCommand