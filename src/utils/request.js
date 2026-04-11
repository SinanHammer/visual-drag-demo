import { ElMessage } from 'element-plus'

export const urlRE = /(https?):\/\/[-A-Za-z0-9+&@#/%?=~_|!:,.;]+[-A-Za-z0-9+&@#/%=~_|]/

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
            resolve(e.target.response)
        }

        xhr.send(JSON.stringify(getURLData(options.data, options.paramType)))
    })
}

function getURLParam(data) {
    let result = ''
    data.forEach(item => {
        if (item[0]) {
            result += `&${item[0]}=${item[1]}`
        }
    })

    return result ? '?' + result : ''
}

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

export function getURL(url) {
    if (!url || typeof url !== 'string') return ''
    return url.startsWith('http') ? url : 'https://' + url
}

export default function requestWarpper(options, obj, key, responseType = 'object') {
    let count = 0
    let timer
    const url = options?.url
    if (url && typeof url === 'string' && !/^\d+$/.test(url) || (url && urlRE.test(getURL(url)))) {
        if (!options.series) {
            request(options, responseType)
            .then(data => {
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
                .then(data => {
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
