// 编辑器自定义事件对象 - 存储事件处理函数
const events = {
    /**
     * 跳转事件 - 跳转到指定 URL
     * @param url - 目标 URL 地址
     */
    redirect(url) {
        if (url) {
            window.location.href = url
        }
    },

    /**
     * 警告事件 - 弹出警告框
     * @param msg - 警告消息内容
     */
    alert(msg) {
        if (msg) {
            alert(msg)
        }
    },
}

// 事件列表配置 - 用于 UI 展示和事件绑定
const eventList = [
    {
        key: 'redirect',
        label: '跳转事件',
        event: events.redirect,
        param: '',
    },
    {
        key: 'alert',
        label: 'alert 事件',
        event: events.alert,
        param: '',
    },
]

export {
    events,
    eventList,
}