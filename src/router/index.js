import { createRouter, createWebHistory } from 'vue-router'

// 路由配置 - 定义应用的路由规则
const routes = [
    {
        path: '/',                          // 根路径
        name: 'Home',                       // 路由名称
        component: () => import('@/views/Home.vue'),  // 首页组件（懒加载）
    },
]

// 创建路由实例
const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes,                       // 路由规则
})

export default router