<template>
    <div class="status-indicator">
        <div class="steps">
            <div
                v-for="(step, index) in steps"
                :key="step.key"
                class="step"
                :class="stepState(index)"
            >
                <span class="step-mark">{{ stepMark(index) }}</span>
                <span class="step-label">{{ step.label }}</span>
            </div>
            <div
                class="step terminal"
                :class="terminalClass"
            >
                <span class="step-mark">{{ terminalMark }}</span>
                <span class="step-label">{{ terminalLabel }}</span>
            </div>
        </div>
        <span v-if="retryCount > 0" class="retry-hint">第 {{ retryCount }} 次重试</span>
    </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
    phase: {
        type: String,
        required: true,
    },
    retryCount: {
        type: Number,
        default: 0,
    },
})

const steps = [
    { key: 'analyzing', label: '分析中' },
    { key: 'generating', label: '生成中' },
    { key: 'validating', label: '校验中' },
]

const activeIndex = computed(() => steps.findIndex(step => step.key === props.phase))

const stepState = (index) => {
    if (activeIndex.value > index) return 'passed'
    if (activeIndex.value === index) return 'active'
    return 'waiting'
}

const stepMark = (index) => {
    if (stepState(index) === 'passed') return '✓'
    return String(index + 1)
}

const terminalClass = computed(() => {
    if (props.phase === 'done') return 'done active'
    if (props.phase === 'failed') return 'failed active'
    return 'waiting'
})

const terminalLabel = computed(() => {
    if (props.phase === 'failed') return '失败'
    return '完成'
})

const terminalMark = computed(() => {
    if (props.phase === 'failed') return '✕'
    return '✓'
})
</script>

<style lang="scss" scoped>
.status-indicator {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 16px;
    border-top: 1px solid var(--ed-border);
    flex-shrink: 0;
}

.steps {
    display: flex;
    align-items: center;
    gap: 12px;
}

.step {
    display: flex;
    align-items: center;
    gap: 4px;
    font-family: var(--ed-font-mono);
    font-size: 11px;

    .step-mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        border: 1px solid var(--ed-border);
        color: var(--ed-text-3);
        font-size: 10px;
    }

    .step-label {
        color: var(--ed-text-3);
    }

    &.active {
        .step-mark {
            border-color: var(--ed-accent);
            color: var(--ed-accent);
            box-shadow: 0 0 6px var(--ed-accent-weak);
        }

        .step-label {
            color: var(--ed-accent);
        }
    }

    &.passed {
        .step-mark {
            border-color: var(--ed-accent);
            color: var(--ed-accent);
        }

        .step-label {
            color: var(--ed-text-2);
        }
    }

    &.terminal {
        &.done.active {
            .step-mark {
                border-color: var(--ed-success);
                color: var(--ed-success);
            }

            .step-label {
                color: var(--ed-success);
            }
        }

        &.failed.active {
            .step-mark {
                border-color: var(--ed-danger);
                color: var(--ed-danger);
            }

            .step-label {
                color: var(--ed-danger);
            }
        }
    }
}

.retry-hint {
    font-family: var(--ed-font-mono);
    font-size: 11px;
    color: var(--ed-warning);
}
</style>
