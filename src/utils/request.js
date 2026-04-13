import { ElMessage } from 'element-plus'

// URL 正则表达式 - 用于验证 http/https URL 格式
export const urlRE = /(https?):\/\/[-A-Za-z0-9+&@#/%?=~_|!:,.;]+[-A-Za-z0-9+&@#/%=~_|]/

/**
 * 基础请求函数 - 使用 XMLHttpRequest 发送 HTTP 请求
 * @param options - 请求配置 {url, method, data, paramType}
 * @returns Promise
 */
function request(options) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.timeout = 6000

        let url = getURL(options.url)
        if (options.method === 'GET') {
            url += `${getURLParam(options.data)}`
        }

        xhr.open(options.method, url)

        xhr.ontimeout = reject
        xhr.onerror = reject
        xhr.onload = (e) => {
            resolve(e.target.responseText)
        }

        xhr.send(JSON.stringify(getURLData(options.data, options.paramType)))
    })
}

/**
 * 将数据转换为 GET 请求的 URL 参数
 * @param data - 参数数组 [[key, value], ...]
 * @returns URL 查询字符串，如 "?key1=value1&key2=value2"
 */
function getURLParam(data) {
    let result = ''
    data.forEach(item => {
        if (item[0]) {
            result += `&${item[0]}=${item[1]}`
        }
    })

    return result ? '?' + result : ''
}

/**
 * 将数据转换为请求体格式
 * @param data - 参数数据
 * @param paramType - 参数类型 ('array' | 'object')
 * @returns 转换后的数据
 */
function getURLData(data, paramType) {
    if (!data) return ''

    if (paramType === 'array') {
        return data
    }

    const result = {}
    data.forEach(item => {
        if (item[0]) {
            result[item[0]] = item[1]
        }
    })

    return result
}

/**
 * 处理 URL - 自动补充协议头
 * @param url - 原始 URL
 * @returns 处理后的完整 URL
 */
export function getURL(url) {
    if (!url || typeof url !== 'string') return ''
    return url.startsWith('http') ? url : 'https://' + url
}

/**
 * 请求包装器 - 支持轮询请求和数据响应处理
 * @param options - 请求配置 {url, method, data, series, time, requestCount}
 * @param obj - 响应数据存储对象
 * @param key - 数据存储的键名
 * @param responseType - 响应类型 ('object' | 'array' | 'string')
 * @returns 取消请求的函数
 */
export default function requestWarpper(options, obj, key, responseType = 'object') {
    let count = 0
    let timer
    const url = options?.url
    if (url && typeof url === 'string' && !/^\d+$/.test(url) || (url && urlRE.test(getURL(url)))) {
        if (!options.series) {
            request(options, responseType)
                .then(async data => {
                    if (responseType === 'object' || responseType === 'array') {
                        obj[key] = JSON.parse(data)
                    } else {
                        obj[key] = data
                    }
                })
                .catch(err => ElMessage.error(err?.message || err))
        } else {
            timer = setInterval(() => {
                if (options.requestCount != 0 && options.requestCount <= count) {
                    clearInterval(timer)
                    return
                }

                count++
                request(options, responseType)
                .then(async data => {
                    if (responseType === 'object' || responseType === 'array') {
                        obj[key] = JSON.parse(data)
                    } else {
                        obj[key] = data
                    }
                })
                .catch(err => ElMessage.error(err?.message || err))
            }, options.time)
        }
    }

    return function cancelRequest() {
        clearInterval(timer)
    }
}