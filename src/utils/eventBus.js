import mitt from 'mitt'

// 事件总线实例 - 用于组件间非父子通信的事件触发和监听
const eventBus = mitt()

export default eventBus