// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useMainStore } from '@/store'

let store

beforeEach(() => {
    window.localStorage.clear()
    setActivePinia(createPinia())
    store = useMainStore()
})

describe('主题模式状态（editor-theme）', () => {
    it('默认深色：无本地存储时 isDarkMode 为 true', () => {
        expect(window.localStorage.getItem('isDarkMode')).toBeNull()
        expect(store.isDarkMode).toBe(true)
    })

    it('toggleDarkMode(false)：切亮色并持久化，画布底色为白色', () => {
        store.toggleDarkMode(false)
        expect(store.isDarkMode).toBe(false)
        expect(window.localStorage.getItem('isDarkMode')).toBe('false')
        expect(store.canvasStyleData.background).toBe('#fff')
    })

    it('toggleDarkMode(true)：切深色并持久化，画布底色为暗灰', () => {
        store.toggleDarkMode(true)
        expect(store.isDarkMode).toBe(true)
        expect(window.localStorage.getItem('isDarkMode')).toBe('true')
        expect(store.canvasStyleData.background).toBe('#817f7f')
    })
})
