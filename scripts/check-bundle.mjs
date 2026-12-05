import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const LIMIT_BYTES = 300 * 1024
const distAssets = join(process.cwd(), 'dist', 'assets')

const entryChunks = readdirSync(distAssets)
.filter((name) => /^index-.*\.js$/.test(name))
.map((name) => ({ name, size: statSync(join(distAssets, name)).size }))

if (entryChunks.length === 0) {
    console.error('check-bundle: 未找到 dist/assets/index-*.js，请先执行 npm run build')
    process.exit(1)
}

let failed = false
for (const { name, size } of entryChunks) {
    const kb = (size / 1024).toFixed(2)
    if (size >= LIMIT_BYTES) {
        failed = true
        console.error(`check-bundle: 超标 ${name} = ${kb} kB（上限 ${LIMIT_BYTES / 1024} kB）`)
    } else {
        console.log(`check-bundle: 通过 ${name} = ${kb} kB`)
    }
}

process.exit(failed ? 1 : 0)
