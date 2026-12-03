export const commonStyle = {
    rotate: 0,
    opacity: 1,
}

export const commonAttr = {
    animations: [],
    events: {},
    groupStyle: {},
    isLock: false,
    isHide: false,
    collapseName: 'style',
    linkage: {
        duration: 0,
        data: [
            {
                id: '',
                label: '',
                event: '',
                style: [{ key: '', value: '' }],
            },
        ],
    },
}

const list = [
    {
        component: 'VText',
        label: '文字',
        propValue: '双击编辑文字',
        icon: 'wenben',
        request: {
            method: 'GET',
            data: [],
            url: '',
            series: false,
            time: 1000,
            paramType: '',
            requestCount: 0,
        },
        style: {
            width: 200,
            height: 28,
            fontSize: 14,
            fontWeight: 400,
            lineHeight: '',
            letterSpacing: 0,
            textAlign: '',
            color: '',
            padding: 4,
        },
    },
    {
        component: 'VButton',
        label: '按钮',
        propValue: '按钮',
        icon: 'button',
        style: {
            width: 100,
            height: 34,
            borderWidth: 1,
            borderColor: '',
            borderRadius: '',
            fontSize: 14,
            fontWeight: 400,
            lineHeight: '',
            letterSpacing: 0,
            textAlign: '',
            color: '',
            backgroundColor: '',
        },
    },
    {
        component: 'Picture',
        label: '图片',
        icon: 'tupian',
        propValue: {
            url: new URL('@/assets/title.jpg', import.meta.url).href,
            flip: {
                horizontal: false,
                vertical: false,
            },
        },
        style: {
            width: 300,
            height: 200,
            borderRadius: '',
        },
    },
    {
        component: 'RectShape',
        label: '矩形',
        propValue: '&nbsp;',
        icon: 'juxing',
        style: {
            width: 200,
            height: 200,
            fontSize: 14,
            fontWeight: 400,
            lineHeight: '',
            letterSpacing: 0,
            textAlign: 'center',
            color: '',
            borderColor: '#000',
            borderWidth: 1,
            backgroundColor: '',
            borderStyle: 'solid',
            borderRadius: '',
            verticalAlign: 'middle',
        },
    },
    {
        component: 'LineShape',
        label: '直线',
        propValue: '',
        icon: 'zhixian',
        style: {
            width: 200,
            height: 2,
            backgroundColor: '#000',
        },
    },
    {
        component: 'CircleShape',
        label: '圆形',
        propValue: '&nbsp;',
        icon: '24gl-circle',
        style: {
            width: 200,
            height: 200,
            fontSize: 14,
            fontWeight: 400,
            lineHeight: '',
            letterSpacing: 0,
            textAlign: 'center',
            color: '',
            borderColor: '#000',
            borderWidth: 1,
            backgroundColor: '',
            borderStyle: 'solid',
            borderRadius: '',
            verticalAlign: 'middle',
        },
    },
    {
        component: 'SVGStar',
        label: '星形',
        icon: 'kongwujiaoxing',
        propValue: '',
        style: {
            width: 80,
            height: 80,
            fontSize: 14,
            fontWeight: 400,
            lineHeight: '',
            letterSpacing: 0,
            textAlign: 'center',
            color: '',
            borderColor: '#000',
            backgroundColor: 'rgba(255, 255, 255, 1)',
        },
    },
    {
        component: 'SVGTriangle',
        label: '三角形',
        icon: 'xingzhuang-sanjiaoxing',
        propValue: '',
        style: {
            width: 80,
            height: 80,
            fontSize: 14,
            fontWeight: 400,
            lineHeight: '',
            letterSpacing: 0,
            textAlign: 'center',
            color: '',
            borderColor: '#000',
            backgroundColor: 'rgba(255, 255, 255, 1)',
        },
    },
    {
        component: 'VTable',
        label: '表格',
        icon: 'biaoge',
        propValue: {
            data: [
                ['表头1', '表头2', '表头3'],
                ['内容1', '内容2', '内容3'],
            ],
            stripe: true,
            thBold: true,
        },
        request: {
            method: 'GET',
            data: [],
            url: '',
            series: false,
            time: 1000,
            paramType: '',
            requestCount: 0,
        },
        style: {
            width: 600,
            height: 200,
            fontSize: 14,
            fontWeight: 400,
            textAlign: 'center',
            color: '',
            backgroundColor: 'rgba(255, 255, 255, 1)',
        },
    },
    {
        component: 'VChart',
        label: '图表',
        icon: 'el-icon-data-analysis',
        propValue: {
            chart: 'VChart',
            option: {
                title: {
                    text: '柱状图',
                    show: true,
                },
                legend: {
                    show: true,
                },
                tooltip: {
                    show: true,
                    trigger: 'item',
                },
                xAxis: {
                    show: true,
                    data: ['A', 'B', 'C', 'D', 'E'],
                },
                yAxis: {},
                series: {
                    type: 'bar',
                    name: '销量',
                    data: [23, 61, 35, 77, 35],
                    itemStyle: {
                        barBorderRadius: 5,
                        borderWidth: 1,
                        borderType: 'solid',
                        borderColor: '#73c0de',
                        shadowColor: '#5470c6',
                        shadowBlur: 3,
                    },
                },
            },
        },
        style: {
            width: 800,
            height: 500,
            borderRadius: '',
        },
    },
]

const gisComponents = [
    {
        component: 'VMap',
        label: '地图底图',
        icon: 'ditu',
        propValue: {
            title: '',
            mapName: 'china',
            roam: true,
            zoom: 1.2,
            center: [104.195397, 35.86166],
            areaColor: '#194a77',
            borderColor: '#4eaef7',
            borderWidth: 1,
            showLabel: true,
            labelColor: '#fff',
            showVisualMap: false,
            visualMin: 0,
            visualMax: 100,
            colorRange: ['#50a3ba', '#eac736', '#d94e5d'],
            data: [],
            regions: [],
        },
        style: {
            width: 800,
            height: 600,
        },
    },
    {
        component: 'VHeatmap',
        label: '热力图',
        icon: 'relitu',
        propValue: {
            title: '热力分布',
            mapName: 'china',
            roam: true,
            zoom: 1.2,
            center: [104.195397, 35.86166],
            pointSize: 12,
            blurSize: 18,
            visualMin: 0,
            visualMax: 100,
            colorRange: ['#313695', '#4575b4', '#74add1', '#abd9e9', '#e0f3f8', '#ffffbf', '#fee090', '#fdae61', '#f46d43', '#d73027', '#a50026'],
            data: [],
        },
        style: {
            width: 800,
            height: 600,
        },
    },
    {
        component: 'VFlowMap',
        label: '迁徙流向',
        icon: 'qianxi',
        propValue: {
            title: '人口迁徙',
            mapName: 'china',
            roam: true,
            zoom: 1.2,
            center: [104.195397, 35.86166],
            animationDuration: 6,
            lineColor: '#fff',
            lineWidth: 1.5,
            lineOpacity: 0.6,
            curveness: 0.3,
            symbolSize: 8,
            pointColor: '#fff',
            points: [],
            lines: [],
        },
        style: {
            width: 800,
            height: 600,
        },
    },
    {
        component: 'VAdminMap',
        label: '行政区划',
        icon: 'xingzhengquhua',
        propValue: {
            title: '行政区域',
            mapName: 'china',
            level: 'province',
            roam: true,
            zoom: 1.2,
            center: [104.195397, 35.86166],
            areaColor: '#e0f3db',
            borderColor: '#4eaef7',
            borderWidth: 1,
            showLabel: true,
            labelColor: '#fff',
            selectedMode: true,
            visualMin: 0,
            visualMax: 100,
            colorRange: ['#e0f3db', '#a8ddb5', '#43a2ca', '#0868ac'],
            data: [],
        },
        style: {
            width: 800,
            height: 600,
        },
    },
    {
        component: 'VTimeline',
        label: '时间轴',
        icon: 'shijian',
        propValue: {
            title: '时序播放',
            timestamps: ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06'],
            darkMode: true,
        },
        style: {
            width: 600,
            height: 80,
        },
    },
    {
        component: 'VScrollTable',
        label: '滚动列表',
        icon: 'el-icon-document-copy',
        propValue: {
            columns: [
                { key: 'name', label: '名称' },
                { key: 'value', label: '数值' },
            ],
            rows: [
                { name: '监测点 A', value: '98.2%' },
                { name: '监测点 B', value: '96.5%' },
                { name: '监测点 C', value: '95.1%' },
                { name: '监测点 D', value: '92.7%' },
                { name: '监测点 E', value: '90.3%' },
            ],
            interval: 2000,
        },
        style: {
            width: 360,
            height: 240,
        },
    },
    {
        component: 'VTimer',
        label: '时间器',
        icon: 'el-icon-timer',
        propValue: {
            showDate: true,
            showSeconds: true,
        },
        style: {
            width: 300,
            height: 80,
        },
    },
    {
        component: 'VCarousel',
        label: '图片轮播',
        icon: 'el-icon-picture-outline',
        propValue: {
            images: [],
            interval: 3000,
        },
        style: {
            width: 400,
            height: 240,
        },
    },
    {
        component: 'VIFrame',
        label: '页面嵌入',
        icon: 'el-icon-monitor',
        propValue: {
            url: '',
        },
        style: {
            width: 480,
            height: 300,
        },
    },
    {
        component: 'VVideo',
        label: '视频监控',
        icon: 'el-icon-video-camera',
        propValue: {
            src: '',
            controls: true,
            autoplay: false,
        },
        style: {
            width: 480,
            height: 300,
        },
    },
]

for (let i = 0, len = list.length; i < len; i++) {
    const item = list[i]
    item.style = { ...commonStyle, ...item.style }
    list[i] = { ...commonAttr, ...item }
}

for (let i = 0, len = gisComponents.length; i < len; i++) {
    const item = gisComponents[i]
    item.style = { ...commonStyle, ...item.style }
    gisComponents[i] = { ...commonAttr, ...item }
}

export default [...list, ...gisComponents]
