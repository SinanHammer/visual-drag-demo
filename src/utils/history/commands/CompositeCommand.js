import BaseCommand from '../BaseCommand'

/**
 * 批量命令 - 将多个命令组合成一个命令
 * 用于一次性执行和撤销多个操作（如同时移动多个组件）
 */
class CompositeCommand extends BaseCommand {
    constructor(options = {}) {
        super(options)
        this.type = 'composite'
        this.commands = options.commands || []  // 子命令数组
        this.description = options.description || '批量操作'
    }

    /**
   * 添加子命令
   * @param command - 要添加的命令
   */
    addCommand(command) {
        this.commands.push(command)
    }

    /**
   * 执行所有子命令
   */
    async execute() {
        for (const cmd of this.commands) {
            await cmd.execute()
        }
    }

    /**
   * 逆向撤销所有子命令
   */
    async undo() {
        for (let i = this.commands.length - 1; i >= 0; i--) {
            await this.commands[i].undo()
        }
    }

    /**
   * 重做所有子命令
   */
    async redo() {
        for (const cmd of this.commands) {
            await cmd.redo()
        }
    }

    /**
   * 获取子命令数量
   * @returns 命令数量
   */
    getCommandCount() {
        return this.commands.length
    }

    /**
   * 获取所有子命令
   * @returns 子命令数组副本
   */
    getCommands() {
        return [...this.commands]
    }
}

export default CompositeCommand