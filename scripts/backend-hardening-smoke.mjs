// 后端加固验收脚本：逐场景以子进程启动独立实例，断言 413/429/400/通用错误/超时路径。
// 用法：npm run test:backend-hardening（需先装依赖；不依赖真实 API key）
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SERVER_ENTRY = path.join(__dirname, '..', 'ai-backend', 'server.js')

let passed = 0
let failed = 0

function check(name, cond, detail = '') {
    if (cond) {
        passed++
        console.log(`  ✓ ${name}`)
    } else {
        failed++
        console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`)
    }
}

function startServer(port, extraEnv = {}) {
    const child = spawn(process.execPath, [SERVER_ENTRY], {
        env: {
            ...process.env,
            PORT: String(port),
            AI_API_KEY: 'dummy-key-for-test',
            ...extraEnv,
        },
        stdio: ['ignore', 'pipe', 'pipe'],
    })
    child.stdout.resume()
    child.stderr.resume()
    return child
}

function stopServer(child) {
    child.kill()
}

async function waitForServer(port, timeoutMs = 8000) {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
        try {
            const res = await fetch(`http://127.0.0.1:${port}/api/health`)
            if (res.ok) return
        } catch {
            // not up yet
        }
        await new Promise((r) => setTimeout(r, 150))
    }
    throw new Error(`服务 ${port} 未在 ${timeoutMs}ms 内就绪`)
}

function post(port, body, headers = {}) {
    return fetch(`http://127.0.0.1:${port}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: typeof body === 'string' ? body : JSON.stringify(body),
    })
}

// 场景 1：>1MB 请求体 → 413，且不进入生成流程
async function scenario413() {
    console.log('\n场景 1：请求体大小限制（>1MB → 413）')
    const port = 3901
    const child = startServer(port, { AI_PROVIDER: 'openai', AI_BASE_URL: 'http://127.0.0.1:9' })
    try {
        await waitForServer(port)
        const big = JSON.stringify({ prompt: 'x'.repeat(1.1 * 1024 * 1024) })
        const res = await post(port, big)
        const json = await res.json()
        check('返回 413', res.status === 413, `实际 ${res.status}`)
        check('错误文案为请求体过大', json.error?.includes('请求体'), json.error)
        const normal = await post(port, { prompt: '正常请求' })
        check('正常请求不受影响（进入生成流程返回 4xx/5xx 而非 413）', normal.status !== 413, `实际 ${normal.status}`)
    } finally {
        stopServer(child)
    }
}

// 场景 2：60 秒内超过 10 次 → 429（用不可达 baseUrl 避免打真实 API，10 次并发）
async function scenario429() {
    console.log('\n场景 2：速率限制（10 次/60s → 429）')
    const port = 3902
    const child = startServer(port, { AI_PROVIDER: 'openai', AI_BASE_URL: 'http://127.0.0.1:9' })
    try {
        await waitForServer(port)
        const statuses = await Promise.all(
            Array.from({ length: 11 }, (_, i) => post(port, { prompt: `req-${i}` }).then((r) => r.status)),
        )
        const limited = statuses.filter((s) => s === 429).length
        const internal = statuses.filter((s) => s === 500).length
        check('恰好 10 次进入生成流程（500）', internal === 10, statuses.join(','))
        check('第 11 次返回 429', limited === 1, statuses.join(','))
        const body = await (await post(port, { prompt: 'req-12' })).json()
        check('429 文案正确', body.error === '请求过于频繁，请稍后再试', body.error)
    } finally {
        stopServer(child)
    }
}

// 场景 3：缺 prompt → 400 具体文案（自有错误）
async function scenario400() {
    console.log('\n场景 3：自有错误返回具体文案（缺 prompt）')
    const port = 3903
    const child = startServer(port)
    try {
        await waitForServer(port)
        const res = await post(port, {})
        const json = await res.json()
        check('返回 400', res.status === 400, `实际 ${res.status}`)
        check('文案具体（prompt 是必需的）', json.error === 'prompt 是必需的', json.error)
    } finally {
        stopServer(child)
    }
}

// 场景 4：内部错误 → 通用文案，不外泄 baseUrl / 内部错误原文
async function scenarioGenericError() {
    console.log('\n场景 4：内部错误返回通用文案')
    const port = 3904
    const child = startServer(port, { AI_PROVIDER: 'openai', AI_BASE_URL: 'http://127.0.0.1:9' })
    try {
        await waitForServer(port)
        const res = await post(port, { prompt: '生成一个地图' })
        const text = await res.text()
        check('返回 500', res.status === 500, `实际 ${res.status}`)
        check('文案为通用错误', text.includes('生成失败'), text.slice(0, 200))
        check('不外泄 baseUrl', !text.includes('127.0.0.1:9'), text.slice(0, 200))
        check('不外泄内部错误原文', !text.includes('fetch failed') && !text.includes('ECONNREFUSED'), text.slice(0, 200))
        check('不含密钥', !text.includes('dummy-key-for-test'), text.slice(0, 200))
    } finally {
        stopServer(child)
    }
}

// 场景 5：AI_TIMEOUT_MS 超时 → 快速失败，走既有重试路径后返回通用文案
async function scenarioTimeout() {
    console.log('\n场景 5：LLM 调用超时（AI_TIMEOUT_MS=100）')
    const hang = createServer((req, res) => setTimeout(() => res.end('{}'), 3000))
    await new Promise((r) => hang.listen(3910, r))
    const port = 3905
    const child = startServer(port, {
        AI_PROVIDER: 'openai',
        AI_BASE_URL: 'http://127.0.0.1:3910/v1',
        AI_TIMEOUT_MS: '100',
    })
    try {
        await waitForServer(port)
        const t0 = Date.now()
        const res = await post(port, { prompt: '生成一个地图' })
        const elapsed = Date.now() - t0
        const text = await res.text()
        check('返回 500', res.status === 500, `实际 ${res.status}`)
        check('快速失败（<8s，含 3 次重试退避）', elapsed < 8000, `实际 ${elapsed}ms`)
        check('文案为通用错误', text.includes('生成失败'), text.slice(0, 200))
    } finally {
        stopServer(child)
        hang.close()
    }
}

// 场景 6：畸形 JSON 请求体 → 400 JSON，不落默认 handler 泄露 stack
async function scenarioMalformedJson() {
    console.log('\n场景 6：畸形 JSON 请求体（stack 泄露防护）')
    const port = 3906
    const child = startServer(port, { AI_PROVIDER: 'openai', AI_BASE_URL: 'http://127.0.0.1:9' })
    try {
        await waitForServer(port)
        const res = await post(port, '{invalid json')
        const text = await res.text()
        check('返回 400', res.status === 400, `实际 ${res.status}`)
        check('响应为 JSON', (res.headers.get('content-type') || '').includes('application/json'), res.headers.get('content-type'))
        check('文案具体（请求体格式错误）', text.includes('请求体格式'), text.slice(0, 200))
        check('不泄露 stack 与解析错误原文', !text.includes('Unexpected token') && !text.includes('at '), text.slice(0, 200))
    } finally {
        stopServer(child)
    }
}

const scenarios = [scenario413, scenario429, scenario400, scenarioGenericError, scenarioTimeout, scenarioMalformedJson]
for (const s of scenarios) {
    try {
        await s()
    } catch (err) {
        failed++
        console.error(`  ✗ 场景执行异常: ${err.message}`)
    }
}

console.log(`\n结果: ${passed} 通过, ${failed} 失败`)
process.exit(failed > 0 ? 1 : 0)
