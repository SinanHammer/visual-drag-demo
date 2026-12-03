// stylelint 18 flat config。旧 .stylelintrc.js 依赖未安装的 scss/vue 扩展包且从未生效；
// 此处以 stylelint-config-standard 为基线，.vue 经 postcss-html 解析，rules 块沿用旧配置。
export default {
    extends: ['stylelint-config-standard'],
    rules: {
        'selector-class-pattern': ['.*'],
        'alpha-value-notation': 'number',
        'color-function-notation': 'legacy',
        'selector-pseudo-element-no-unknown': [
            true,
            {
                ignorePseudoElements: ['v-deep'],
            },
        ],
        'no-descending-specificity': null,
        'font-family-no-missing-generic-family-keyword': null,
        'selector-type-no-unknown': null,
        'at-rule-no-unknown': null,
        'no-duplicate-selectors': null,
        'no-empty-source': null,
        'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global', 'deep'] }],
    },
    overrides: [
        {
            files: ['**/*.vue'],
            customSyntax: 'postcss-html',
        },
        {
            files: ['**/*.{scss,css,sass}'],
            customSyntax: 'postcss-scss',
        },
    ],
}
