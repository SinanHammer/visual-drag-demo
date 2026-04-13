import { $ } from './utils'
import { mod360 } from './translate'

/**
 * 运行动画函数 - 为 DOM 元素执行 CSS 动画序列
 * @param $el - 要执行动画的 DOM 元素
 * @param animations - 动画配置数组，每个动画包含 {animationTime, value, isLoop}
 */
export default async function runAnimation($el, animations = []) {
    const play = (animation) => new Promise(resolve => {
        const { animationTime, value = '', isLoop } = animation
        $el.style.setProperty('--time', animationTime + 's')
        $el.classList.add(value, 'animated', utilsHandle(isLoop))
        const removeAnimation = () => {
            $el.removeEventListener('animationend', removeAnimation)
            $el.removeEventListener('animationcancel', removeAnimation)
            $el.classList.remove(value, 'animated', utilsHandle(isLoop))
            $el.style.removeProperty('--time')
            resolve()
        }
            
        $el.addEventListener('animationend', removeAnimation)
        $el.addEventListener('animationcancel', removeAnimation)
    })

    // 依次播放每个动画
    for (let i = 0, len = animations.length; i < len; i++) {
        await play(animations[i])
    }
}

/**
 * 处理循环动画的 CSS 类名
 * @param isLoop - 是否循环播放
 * @returns 'infinite' 或 'no-infinite'
 */
function utilsHandle(isLoop) {
    return isLoop ? 'infinite' : 'no-infinite'
}