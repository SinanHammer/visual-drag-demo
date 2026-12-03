<template>
    <div class="v-timeline-container" :class="{ dark: isDark }">
        <div class="timeline-header">
            <span class="timeline-title">{{ propValue.title || '时间轴' }}</span>
        </div>
        <div class="timeline-controls">
            <button class="ctrl-btn" title="回到起点" @click="skipToStart">
                ⏮
            </button>
            <button class="ctrl-btn play-btn" :title="playing ? '暂停' : '播放'" @click="togglePlay">
                {{ playing ? '⏸' : '▶' }}
            </button>
            <button class="ctrl-btn" title="跳到终点" @click="skipToEnd">
                ⏭
            </button>
            <div class="timeline-slider">
                <input
                    v-model.number="currentFrame"
                    type="range"
                    :min="0"
                    :max="maxFrame"
                    class="slider"
                    @input="onSliderInput"
                />
            </div>
            <span class="frame-label">{{ currentLabel }}</span>
            <select v-model.number="interval" class="speed-select" title="播放速度">
                <option :value="2000">0.5x</option>
                <option :value="1000">1x</option>
                <option :value="500">2x</option>
                <option :value="250">4x</option>
            </select>
        </div>
        <div class="timeline-progress">
            <div class="progress-bar" :style="{ width: progressPercent + '%' }"></div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import eventBus from '@/utils/eventBus'
import { useOnEvent } from '@/custom-component/common/useOnEvent'

const props = defineProps({
    propValue: {
        type: Object,
        required: true,
        default: () => ({}),
    },
    element: {
        type: Object,
        default: () => ({}),
    },
})

useOnEvent(props)

const playing = ref(false)
const currentFrame = ref(0)
const interval = ref(1000)
let timer = null

// 时间戳列表
const timestamps = computed(() => props.propValue.timestamps || [])
const maxFrame = computed(() => Math.max(0, timestamps.value.length - 1))
const isDark = computed(() => props.propValue.darkMode !== false)

const currentLabel = computed(() => {
    if (timestamps.value.length === 0) return '--'
    return timestamps.value[currentFrame.value] || '--'
})

const progressPercent = computed(() => {
    if (maxFrame.value === 0) return 0
    return (currentFrame.value / maxFrame.value) * 100
})

// 播放/暂停
const togglePlay = () => {
    playing.value = !playing.value
    if (playing.value) {
        startPlayback()
    } else {
        stopPlayback()
    }
}

const startPlayback = () => {
    stopPlayback()
    timer = setInterval(() => {
        if (currentFrame.value >= maxFrame.value) {
            // 循环播放
            currentFrame.value = 0
        } else {
            currentFrame.value++
        }
    }, interval.value)
}

const stopPlayback = () => {
    if (timer) {
        clearInterval(timer)
        timer = null
    }
}

const skipToStart = () => {
    currentFrame.value = 0
}

const skipToEnd = () => {
    currentFrame.value = maxFrame.value
}

const onSliderInput = () => {
    // 手动拖拽时暂停播放
    if (playing.value) {
        stopPlayback()
        playing.value = false
    }
}

// 速度变化时，如果正在播放则重启定时器
watch(interval, () => {
    if (playing.value) {
        startPlayback()
    }
})

// 帧变化时广播 gis:time-change 事件
watch(currentFrame, (frame) => {
    const timestamp = timestamps.value[frame]
    if (timestamp !== undefined) {
        eventBus.emit('gis:time-change', {
            componentId: props.element.id,
            timestamp,
            frame,
        })
    }
})

onBeforeUnmount(() => {
    stopPlayback()
})
</script>

<style scoped>
.v-timeline-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 8px 16px;
  background: rgb(10, 22, 40, 0.85);
  border-radius: 6px;
  border: 1px solid rgb(78, 174, 247, 0.3);
  color: #fff;
  font-size: 12px;
  box-sizing: border-box;
}

.timeline-header {
  margin-bottom: 6px;
}

.timeline-title {
  font-size: 13px;
  font-weight: 500;
  color: #4eaef7;
}

.timeline-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ctrl-btn {
  width: 28px;
  height: 28px;
  border: 1px solid rgb(78, 174, 247, 0.5);
  background: rgb(78, 174, 247, 0.1);
  color: #fff;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.ctrl-btn:hover {
  background: rgb(78, 174, 247, 0.3);
}

.play-btn {
  width: 32px;
  height: 32px;
  font-size: 14px;
}

.timeline-slider {
  flex: 1;
}

.slider {
  width: 100%;
  height: 4px;
  appearance: none;
  background: rgb(78, 174, 247, 0.2);
  border-radius: 2px;
  outline: none;
  cursor: pointer;
}

.slider::-webkit-slider-thumb {
  appearance: none;
  width: 12px;
  height: 12px;
  background: #4eaef7;
  border-radius: 50%;
  cursor: pointer;
}

.frame-label {
  min-width: 60px;
  text-align: center;
  color: #a0cfff;
  font-family: monospace;
}

.speed-select {
  background: rgb(78, 174, 247, 0.1);
  border: 1px solid rgb(78, 174, 247, 0.5);
  color: #fff;
  border-radius: 4px;
  padding: 2px 6px;
  font-size: 11px;
  cursor: pointer;
}

.timeline-progress {
  height: 3px;
  background: rgb(78, 174, 247, 0.15);
  border-radius: 2px;
  margin-top: 6px;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #4eaef7, #00d4ff);
  border-radius: 2px;
  transition: width 0.3s ease;
}
</style>
