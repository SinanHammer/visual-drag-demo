import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

// manualChunks：按依赖 id 匹配传递依赖，把大体量第三方库拆出主 chunk。
// 见 .viberigor/changes/stage3-perf-security/design.md 决策 1。
const vendorGroups = {
    'element-plus': ['element-plus', '@element-plus'],
    'vue-vendor': ['vue', 'vue-router', 'pinia'],
    echarts: ['echarts', 'vue-echarts', 'zrender'],
    ace: ['ace-builds'],
}

function manualChunks(id) {
    if (!id.includes('node_modules')) return undefined
    for (const [name, pkgs] of Object.entries(vendorGroups)) {
        if (pkgs.some((pkg) => id.includes(`node_modules/${pkg}`))) {
            return name
        }
    }
    return undefined
}

export default defineConfig({
    build: {
        rollupOptions: {
            output: {
                manualChunks,
            },
        },
    },
    plugins: [
        vue(),
        AutoImport({
            resolvers: [ElementPlusResolver()],
            imports: ['vue', 'vue-router', 'pinia'],
            dts: 'src/auto-imports.d.ts',
        }),
        Components({
            resolvers: [ElementPlusResolver()],
            dts: 'src/components.d.ts',
        }),
    ],
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src'),
        },
    },
    css: {
        preprocessorOptions: {
            scss: {
                additionalData: '@use "@/styles/variable.scss" as *;',
            },
        },
    },
    server: {
        port: 8080,
        proxy: {
            '/api': {
                target: 'http://localhost:3001',
                changeOrigin: true,
            },
        },
    },
})
