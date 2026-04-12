import generateID from '@/utils/generateID'

class BaseCommand {
  constructor(options = {}) {
    this.id = generateID()
    this.timestamp = Date.now()
    this.description = options.description || ''
    this.type = options.type || 'base'
  }

  execute() {
    throw new Error('execute must be implemented')
  }

  undo() {
    throw new Error('undo must be implemented')
  }

  redo() {
    return this.execute()
  }

  canMerge(other) {
    return false
  }

  merge(other) {
    return this
  }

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
