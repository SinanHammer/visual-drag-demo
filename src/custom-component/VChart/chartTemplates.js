/**
 * ECharts 图表模板库（GIS-05/06）：15 类预置模板，供 VChart 按类型一键切换。
 * 每个模板返回一份可直接渲染的最小 option；数据为示例值，可被画布数据源覆盖。
 */
export const CHART_TYPES = [
    'line',
    'bar',
    'pie',
    'scatter',
    'radar',
    'funnel',
    'gauge',
    'heatmap',
    'map',
    'sankey',
    'treemap',
    'sunburst',
    'graph',
    'tree',
    'boxplot',
]

export const CHART_TYPE_LABELS = {
    line: '折线图',
    bar: '柱状图',
    pie: '饼图',
    scatter: '散点图',
    radar: '雷达图',
    funnel: '漏斗图',
    gauge: '仪表盘',
    heatmap: '热力图',
    map: '地图',
    sankey: '桑基图',
    treemap: '矩形树图',
    sunburst: '旭日图',
    graph: '关系图',
    tree: '树图',
    boxplot: '箱线图',
}

const months = ['1月', '2月', '3月', '4月', '5月', '6月']

function base(title) {
    return {
        title: { text: title, left: 'center', textStyle: { fontSize: 14 } },
        tooltip: { show: true },
        legend: { show: false },
    }
}

const templates = {
    line: () => ({
        ...base('折线图'),
        xAxis: { type: 'category', data: months },
        yAxis: { type: 'value' },
        series: [{ type: 'line', data: [120, 200, 150, 80, 270, 310], smooth: true }],
    }),
    bar: () => ({
        ...base('柱状图'),
        xAxis: { type: 'category', data: months },
        yAxis: { type: 'value' },
        series: [{ type: 'bar', data: [120, 200, 150, 80, 270, 310] }],
    }),
    pie: () => ({
        ...base('饼图'),
        series: [{
            type: 'pie',
            radius: '60%',
            data: [
                { name: 'A', value: 120 },
                { name: 'B', value: 200 },
                { name: 'C', value: 150 },
            ],
        }],
    }),
    scatter: () => ({
        ...base('散点图'),
        xAxis: { type: 'value' },
        yAxis: { type: 'value' },
        series: [{ type: 'scatter', data: [[10, 20], [30, 40], [50, 25], [70, 60]] }],
    }),
    radar: () => ({
        ...base('雷达图'),
        radar: {
            indicator: [
                { name: '销售', max: 100 },
                { name: '管理', max: 100 },
                { name: '技术', max: 100 },
                { name: '客服', max: 100 },
                { name: '研发', max: 100 },
            ],
        },
        series: [{ type: 'radar', data: [{ value: [80, 70, 90, 60, 85], name: '预算分配' }] }],
    }),
    funnel: () => ({
        ...base('漏斗图'),
        series: [{
            type: 'funnel',
            data: [
                { name: '展现', value: 100 },
                { name: '点击', value: 80 },
                { name: '访问', value: 60 },
                { name: '下单', value: 40 },
                { name: '付款', value: 20 },
            ],
        }],
    }),
    gauge: () => ({
        ...base('仪表盘'),
        series: [{ type: 'gauge', data: [{ value: 68, name: '完成率' }] }],
    }),
    heatmap: () => ({
        ...base('热力图'),
        xAxis: { type: 'category', data: ['周一', '周二', '周三', '周四', '周五'] },
        yAxis: { type: 'category', data: ['上午', '下午', '晚间'] },
        visualMap: { min: 0, max: 10, calculable: true },
        series: [{
            type: 'heatmap',
            data: [[0, 0, 5], [1, 1, 7], [2, 2, 3], [3, 0, 9], [4, 1, 4]],
        }],
    }),
    map: () => ({
        ...base('地图'),
        visualMap: { min: 0, max: 100, calculable: true },
        series: [{
            type: 'map',
            map: 'china',
            data: [
                { name: '广东省', value: 90 },
                { name: '北京市', value: 70 },
                { name: '四川省', value: 50 },
            ],
        }],
    }),
    sankey: () => ({
        ...base('桑基图'),
        series: [{
            type: 'sankey',
            data: [
                { name: '入口' }, { name: '处理' }, { name: '出口 A' }, { name: '出口 B' },
            ],
            links: [
                { source: '入口', target: '处理', value: 100 },
                { source: '处理', target: '出口 A', value: 60 },
                { source: '处理', target: '出口 B', value: 40 },
            ],
        }],
    }),
    treemap: () => ({
        ...base('矩形树图'),
        series: [{
            type: 'treemap',
            data: [
                { name: '华东', value: 80, children: [{ name: '上海', value: 45 }, { name: '杭州', value: 35 }] },
                { name: '华南', value: 50, children: [{ name: '深圳', value: 30 }, { name: '广州', value: 20 }] },
            ],
        }],
    }),
    sunburst: () => ({
        ...base('旭日图'),
        series: [{
            type: 'sunburst',
            data: [
                { name: '研发', value: 60, children: [{ name: '前端', value: 30 }, { name: '后端', value: 30 }] },
                { name: '运营', value: 40 },
            ],
        }],
    }),
    graph: () => ({
        ...base('关系图'),
        series: [{
            type: 'graph',
            layout: 'force',
            roam: true,
            data: [
                { name: '中心', symbolSize: 40 },
                { name: '节点 A', symbolSize: 25 },
                { name: '节点 B', symbolSize: 25 },
            ],
            links: [
                { source: '中心', target: '节点 A' },
                { source: '中心', target: '节点 B' },
            ],
        }],
    }),
    tree: () => ({
        ...base('树图'),
        series: [{
            type: 'tree',
            data: [{
                name: '根',
                children: [
                    { name: '分支 A', children: [{ name: 'A-1' }, { name: 'A-2' }] },
                    { name: '分支 B' },
                ],
            }],
        }],
    }),
    boxplot: () => ({
        ...base('箱线图'),
        xAxis: { type: 'category', data: ['组 1', '组 2'] },
        yAxis: { type: 'value' },
        series: [{ type: 'boxplot', data: [[10, 30, 50, 70, 90], [20, 40, 45, 60, 85]] }],
    }),
}

export function getChartTemplate(type) {
    const factory = templates[type]
    if (!factory) return null
    return factory()
}

export function hasChartTemplate(type) {
    return Object.prototype.hasOwnProperty.call(templates, type)
}
