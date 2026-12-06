<template>
    <div class="animation-list">
        <div class="div-animation">
            <el-button @click="isShowAnimation = true">添加动画</el-button>
            <el-button @click="previewAnimate">预览动画</el-button>
            <div>
                <el-tag
                    v-for="(tag, index) in curComponent.animations"
                    :key="index"
                    closable
                    @close="removeAnimation(index)"
                >
                    {{ tag.label }}
                    <i class="cursor el-icon-setting" @click="handleAnimationSetting(index)"></i>
                </el-tag>
            </div>
        </div>

        <!-- 选择动画 -->
        <Modal v-model="isShowAnimation">
            <el-tabs v-model="animationActiveName">
                <el-tab-pane
                    v-for="item in animationClassData"
                    :key="item.label"
                    :label="item.label"
                    :name="item.label"
                >
                    <el-scrollbar class="animate-container">
                        <div
                            v-for="animate in item.children"
                            :ref="setItemRef"
                            :key="animate.value"
                            class="animate"
                            @mouseenter="handleRunAnimation(animate)"
                            @click="addAnimation(animate)"
                        >
                            <div>
                                {{ animate.label }}
                            </div>
                        </div>
                    </el-scrollbar>
                </el-tab-pane>
            </el-tabs>
        </Modal>
        <!-- 编辑动画配置 -->
        <AnimationSettingModal
            v-if="isShowAnimationSetting"
            :cur-index="curIndex"
            @close="isShowAnimationSetting = false"
        />
    </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUpdate } from 'vue'
import Modal from '@/components/Modal.vue'
import eventBus from '@/utils/eventBus'
import animationClassData from '@/utils/animationClassData'
import { useMainStore } from '@/store'
import { storeToRefs } from 'pinia'
import runAnimation from '@/utils/runAnimation'
import AnimationSettingModal from './AnimationSettingModal.vue'

const store = useMainStore()
const { curComponent } = storeToRefs(store)

const isShowAnimation = ref(false)
const hoverPreviewAnimate = ref('')
const animationActiveName = ref('进入')
const showAnimatePanel = ref(false)
const timer = ref(null)
const isShowAnimationSetting = ref(false)
const curIndex = ref(0)

// 使用 Map 存储多个 ref
const animateRefs = new Map()

const setItemRef = (el) => {
    if (el) {
        // 从 el 的 key 属性获取 animate.value
        const animateValue = el.__vueParentComponent?.props?.key || el.getAttribute('data-animate-value')
        animateRefs.set(animateValue, el)
    }
}

// 在更新前清空 refs
onBeforeUpdate(() => {
    animateRefs.clear()
})

const addAnimation = (animate) => {
    store.addAnimation(animate)
    isShowAnimation.value = false
}

const previewAnimate = () => {
    eventBus.emit('runAnimation')
}

const removeAnimation = (index) => {
    store.removeAnimation(index)
    if (!curComponent.value.animations.length) { // 清空动画数据，停止运动
        eventBus.emit('stopAnimation')
    }
}

const handleAnimationSetting = (index) => {
    isShowAnimationSetting.value = true
    curIndex.value = index
}

const handleRunAnimation = async (animate) => {
    if (animate.pending) return

    animate.pending = true
    // 获取对应的 DOM 元素
    const el = animateRefs.get(animate.value)
    if (el) {
        await runAnimation(el, [animate])
    }

    // 防止无限触发同一元素的动画
    setTimeout(() => {
        animate.pending = false
    }, 100)
}
</script>

<style lang="scss">
.animation-list {
    .cursor {
        cursor: pointer;
    }

    .div-animation {
        text-align: center;

        & > div {
            margin-top: 20px;
        }

        .el-tag {
            display: block;
            width: 50%;
            margin: auto;
            margin-bottom: 10px;
        }
    }

    .el-scrollbar__view {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        padding-left: 10px;

        .animate {
            cursor: pointer;
        }

        .animate > div {
            width: 100px;
            height: 60px;
            background: var(--ed-bg-elevated);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 12px;
            margin-bottom: 10px;
            font-size: 12px;
            color: var(--ed-text-1);
            border-radius: 3px;
            user-select: none;
            cursor: pointer;
        }
    }
}
</style>
