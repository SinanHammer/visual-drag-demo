<template>
    <div class="v-scroll-table">
        <div class="scroll-header" :style="{ height: headerHeight + 'px' }">
            <span
                v-for="(col, i) in columns"
                :key="i"
                class="scroll-cell"
                :style="{ width: col.width || `${100 / columns.length}%` }"
            >{{ col.label }}</span>
        </div>
        <div class="scroll-body" ref="bodyRef">
            <div
                v-for="(row, r) in displayRows"
                :key="r"
                class="scroll-row"
            >
                <span
                    v-for="(col, i) in columns"
                    :key="i"
                    class="scroll-cell"
                    :style="{ width: col.width || `${100 / columns.length}%` }"
                >{{ row[col.key] }}</span>
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useOnEvent } from '../common/useOnEvent'

const props = defineProps({
    propValue: {
        type: Object,
        default: () => ({ columns: [], rows: [], interval: 2000 }),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

useOnEvent(props)

const columns = computed(() => props.propValue.columns || [])
const rows = computed(() => props.propValue.rows || [])
const headerHeight = 32

const offset = ref(0)
const bodyRef = ref(null)
let timer = null

const displayRows = computed(() => {
    if (!rows.value.length) return []
    const list = rows.value
    const head = offset.value % list.length
    return list.slice(head).concat(list.slice(0, head))
})

onMounted(() => {
    const interval = Math.max(1000, Number(props.propValue.interval) || 2000)
    timer = setInterval(() => {
        offset.value += 1
    }, interval)
})

onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
})
</script>

<style lang="scss" scoped>
.v-scroll-table {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    font-size: 12px;
    color: #dce6f2;
    background: rgba(8, 34, 63, 0.55);
}

.scroll-header {
    display: flex;
    align-items: center;
    background: rgba(30, 90, 160, 0.45);
    font-weight: 600;
}

.scroll-body {
    flex: 1;
    overflow: hidden;
}

.scroll-row {
    display: flex;
    align-items: center;
    height: 28px;
    border-bottom: 1px dashed rgba(120, 170, 220, 0.2);
}

.scroll-cell {
    padding: 0 8px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    box-sizing: border-box;
}
</style>
