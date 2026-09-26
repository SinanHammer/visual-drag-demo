import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const componentRoot = path.resolve(scriptDir, '../src/custom-component')

async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true })
    const result = []
    for (const entry of entries) {
        const absolute = path.join(directory, entry.name)
        if (entry.isDirectory()) {
            result.push(...await walk(absolute))
        } else if (entry.name === 'Component.vue') {
            result.push(absolute)
        }
    }
    return result
}

const componentFiles = (await walk(componentRoot)).sort()
const components = componentFiles.map((file) => {
    const relative = path.relative(componentRoot, file).split(path.sep).join('/')
    const parts = relative.split('/')
    return {
        name: parts.at(-2),
        path: `src/custom-component/${relative}`,
        domain: parts[0] === 'gis' ? 'GIS' : '通用/其他',
    }
})

// 图表模板数（GIS-05：可复现的图表类型口径）
const templateSource = await readFile(
    path.resolve(scriptDir, '../src/custom-component/VChart/chartTemplates.js'),
    'utf-8',
)
const chartTypes = [...templateSource.matchAll(/\b([a-z]+):\s*\(\)\s*=>/g)].map((m) => m[1])

const summary = {
    total: components.length,
    gis: components.filter((component) => component.domain === 'GIS').length,
    chartTemplates: chartTypes.length,
    chartTypes,
    components,
}

console.log(JSON.stringify(summary, null, 2))
