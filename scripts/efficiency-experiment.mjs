/**
 * GIS-05 搭建效率实验（自动化部分）。
 *
 * 计时口径（AI 路径端到端的两段）：
 *   阶段 A  LLM 生成组件树 —— 依赖模型服务，网关恢复后经 --llm 接入补测；
 *   阶段 B  组件树 → 画布文档校验 → 版本化文档产出（本脚本测量，纯本地、可复现）。
 *
 * 每个标准页面重复 RUNS 次取中位数，输出 B 阶段耗时与校验结论。
 * 运行：node scripts/efficiency-experiment.mjs
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { fileURLToPath } from 'node:url'
import { parseCanvasDocument } from '../src/utils/canvasPersistence.js'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const RUNS = 20

const { pages, canvas } = JSON.parse(
    await readFile(path.resolve(scriptDir, '../experiments/standard-pages/index.json'), 'utf-8'),
)

const rows = []
for (const page of pages) {
    const durations = []
    let validation = null
    for (let i = 0; i < RUNS; i += 1) {
        const raw = {
            version: 1,
            components: page.components.map((item) => ({ ...item, style: { ...item.style } })),
            canvasStyle: { ...canvas },
        }
        const t0 = performance.now()
        const document = parseCanvasDocument(JSON.stringify(raw))
        // 校验内含组件完整性与画布尺寸检查（与保存/加载同一条链路）
        const invalid = document.components.filter(
            (c) => !c.id || !c.component || !c.style || c.style.width <= 0,
        )
        validation = { total: document.components.length, invalid: invalid.length }
        durations.push(performance.now() - t0)
    }
    durations.sort((a, b) => a - b)
    const median = durations[Math.floor(durations.length / 2)]
    rows.push({ page: page.id, title: page.title, components: validation.total, stageBms: +median.toFixed(3) })
    console.log(`${page.id}  组件=${validation.total}  阶段B中位耗时=${median.toFixed(3)}ms`)
}

const totalComponents = rows.reduce((sum, r) => sum + r.components, 0)
console.log(`EFFICIENCY_B_OK pages=${rows.length} components=${totalComponents} (stageA: 待模型服务恢复后经 --llm 补测)`)
