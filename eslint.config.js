import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'

// 从 .eslintrc.js（eslint 9/10 下从未实际生效）逐条搬运的 rules 块。
// 其中依赖 @vue/airbnb 间接提供插件的 off 规则（vuejs-accessibility/*、import/*）被剔除：
// 插件未安装且规则全为 off，剔除无行为变化。
export default [
    {
        ignores: ['dist/**', 'node_modules/**', '.qoder/**', '.claude/**', '.codebuddy/**', '**/iconfont/**'],
    },
    ...pluginVue.configs['flat/recommended'],
    {
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
        rules: {
            'no-console': 'off',
            'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'off',
            'array-element-newline': ['error', 'consistent'],
            indent: ['error', 4, { MemberExpression: 0, SwitchCase: 1, ignoredNodes: ['TemplateLiteral'] }],
            quotes: ['error', 'single'],
            'comma-dangle': ['error', 'always-multiline'],
            semi: ['error', 'never'],
            'object-curly-spacing': ['error', 'always'],
            'max-len': ['warn', 140], // 首跑基线降为 warn：旧配置从未生效，存量超长行过多，逐行改写风险大
            'no-new': 'off',
            'linebreak-style': 'off',
            'eol-last': 'off',
            'no-shadow': 'off',
            'no-unused-vars': 'warn',
            'arrow-parens': 'off',
            eqeqeq: 'off',
            'no-param-reassign': 'off',
            'no-use-before-define': 'off',
            'no-continue': 'off',
            'prefer-destructuring': 'off',
            'no-plusplus': 'off',
            'prefer-const': 'off',
            'no-prototype-builtins': 'off',
            'consistent-return': 'off',
            'vue/require-component-is': 'off',
            'prefer-template': 'off',
            'one-var-declaration-per-line': 'off',
            'one-var': 'off',
            'object-curly-newline': 'off',
            'default-case': 'off',
            'no-trailing-spaces': 'off',
            'func-names': 'off',
            radix: 'off',
            'no-unused-expressions': 'off',
            'no-underscore-dangle': 'off',
            'no-nested-ternary': 'off',
            'no-restricted-syntax': 'off',
            'no-mixed-operators': 'off',
            'no-await-in-loop': 'off',
            'template-curly-spacing': 'off',
            'vue/html-indent': ['error', 4, {
                attribute: 1,
                baseIndent: 1,
                closeBracket: 0,
                alignAttributesVertically: true,
                ignores: [],
            }],
            'vue/html-self-closing': 'off',
            'vue/singleline-html-element-content-newline': 'off',
            'vue/max-attributes-per-line': ['error', {
                singleline: {
                    max: 3,
                },
                multiline: {
                    max: 1,
                },
            }],
            'no-return-assign': 'off',
            'vue/multi-word-component-names': 'off',
            'vue/no-mutating-props': 'off',
        },
    },
]
