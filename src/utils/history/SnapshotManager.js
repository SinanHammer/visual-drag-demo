/**
 * 快照管理器 - 管理组件状态的快照
 * 用于记录和恢复组件的部分或全部属性
 */
class SnapshotManager {
  constructor() {
    this.snapshots = new Map()  // 快照存储 Map
  }

  /**
   * 创建快照 - 记录组件指定字段的值
   * @param component - 目标组件
   * @param changedFields - 要记录的字段数组（如 ['style.top', 'style.left']）
   * @returns 快照对象或 null
   */
  createSnapshot(component, changedFields) {
    if (!component || !changedFields || changedFields.length === 0) {
      return null
    }

    const snapshot = {}
    changedFields.forEach(field => {
      const value = this.getValueByPath(component, field)
      snapshot[field] = this.deepCopy(value)
    })
    return snapshot
  }

  /**
   * 应用快照 - 将快照数据恢复到组件
   * @param component - 目标组件
   * @param snapshot - 快照对象
   */
  applySnapshot(component, snapshot) {
    if (!component || !snapshot) {
      return
    }

    Object.keys(snapshot).forEach(field => {
      this.setValueByPath(component, field, snapshot[field])
    })
  }

  /**
   * 根据路径获取值 - 支持嵌套属性访问（如 'style.left'）
   * @param obj - 目标对象
   * @param path - 属性路径
   * @returns 属性值
   */
  getValueByPath(obj, path) {
    if (!path) return obj
    
    const keys = path.split('.')
    let result = obj
    
    for (const key of keys) {
      if (result === null || result === undefined) {
        return undefined
      }
      result = result[key]
    }
    return result
  }

  /**
   * 根据路径设置值 - 支持嵌套属性访问
   * @param obj - 目标对象
   * @param path - 属性路径
   * @param value - 要设置的值
   */
  setValueByPath(obj, path, value) {
    if (!path) return

    const keys = path.split('.')
    let current = obj

    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i]
      if (current[key] === null || current[key] === undefined) {
        current[key] = {}
      }
      current = current[key]
    }

    current[keys[keys.length - 1]] = value
  }

  /**
   * 深拷贝数据 - 递归拷贝对象或数组
   * @param data - 要拷贝的数据
   * @returns 拷贝后的数据
   */
  deepCopy(data) {
    if (data === null || data === undefined) {
      return data
    }

    if (typeof data !== 'object') {
      return data
    }

    if (Array.isArray(data)) {
      return data.map(item => this.deepCopy(item))
    }

    const result = {}
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        result[key] = this.deepCopy(data[key])
      }
    }
    return result
  }

  /**
   * 清空所有快照
   */
  clear() {
    this.snapshots.clear()
  }
}

export default SnapshotManager