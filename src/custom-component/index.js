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

export function registerComponents(app) {
    components.forEach(key => {
        app.component(key, defineAsyncComponent(() => import(`@/custom-component/${key}/Component.vue`)))
        app.component(key + 'Attr', defineAsyncComponent(() => import(`@/custom-component/${key}/Attr.vue`)))
    })

    svgs.forEach(key => {
        app.component(key, defineAsyncComponent(() => import(`@/custom-component/svgs/${key}/Component.vue`)))
        app.component(key + 'Attr', defineAsyncComponent(() => import(`@/custom-component/svgs/${key}/Attr.vue`)))
    })

    gisComponents.forEach(key => {
        app.component(key, defineAsyncComponent(() => import(`@/custom-component/gis/${key}/Component.vue`)))
        app.component(key + 'Attr', defineAsyncComponent(() => import(`@/custom-component/gis/${key}/Attr.vue`)))
    })
}
