import { defineAsyncComponent } from 'vue'

const components = [
    'CircleShape',
    'Picture',
    'VText',
    'VButton',
    'Group',
    'RectShape',
    'LineShape',
    'VTable',
    'VChart',
    'VScrollTable',
    'VTimer',
    'VCarousel',
    'VIFrame',
    'VVideo',
]

const svgs = [
    'SVGStar',
    'SVGTriangle',
]

const gisComponents = [
    'VMap',
    'VHeatmap',
    'VFlowMap',
    'VAdminMap',
    'VTimeline',
]

const modules = import.meta.glob('./**/*.vue')

function register(app, name, path) {
    const loader = modules[path]
    if (!loader) {
        throw new Error(`未找到组件文件：${path}`)
    }
    app.component(name, defineAsyncComponent(loader))
}

export function registerComponents(app) {
    components.forEach(key => {
        register(app, key, `./${key}/Component.vue`)
        register(app, key + 'Attr', `./${key}/Attr.vue`)
    })

    svgs.forEach(key => {
        register(app, key, `./svgs/${key}/Component.vue`)
        register(app, key + 'Attr', `./svgs/${key}/Attr.vue`)
    })

    gisComponents.forEach(key => {
        register(app, key, `./gis/${key}/Component.vue`)
        register(app, key + 'Attr', `./gis/${key}/Attr.vue`)
    })
}
