import BaseCommand from '../BaseCommand'

class CompositeCommand extends BaseCommand {
  constructor(options = {}) {
    super(options)
    this.type = 'composite'
    this.commands = options.commands || []
    this.description = options.description || '批量操作'
  }

  addCommand(command) {
    this.commands.push(command)
  }

  execute() {
    this.commands.forEach(cmd => cmd.execute())
  }

  undo() {
    for (let i = this.commands.length - 1; i >= 0; i--) {
      this.commands[i].undo()
    }
  }

  redo() {
    this.commands.forEach(cmd => cmd.redo())
  }

  getCommandCount() {
    return this.commands.length
  }

  getCommands() {
    return [...this.commands]
  }
}

export default CompositeCommand
