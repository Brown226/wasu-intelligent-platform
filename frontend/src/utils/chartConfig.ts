import * as echarts from 'echarts';
import 'echarts-wordcloud'; // 导入词云扩展

/**
 * @file chartConfig.ts
 * @description 图表配置工具，集中管理所有图表的配置逻辑
 * 
 * @purpose 集中管理所有图表的配置逻辑，提高可维护性和复用性
 * 为不同类型的图表提供统一的数据处理和配置生成方法
 * 
 * @features
 * - 热力图配置：展示二级助手调用热力分布
 * - 趋势图配置：展示总调用次数变化趋势
 * - 词云图配置：展示关键词分布
 * - 关键词柱状图配置：展示TOP10关键词
 * - 高频问题柱状图配置：展示TOP10高频问题
 * 
 * @dependencies
 * - ECharts：图表渲染库
 * 
 * @usage
 * ```typescript
 * import { heatmapConfig, trendConfig } from '../utils/chartConfig'
 * 
 * // 获取热力图配置
 * const heatmapOption = heatmapConfig.getOption(data)
 * 
 * // 获取趋势图配置
 * const trendOption = trendConfig.getOption(data)
 * 
 * // 在ChartComponent中使用
 * <ChartComponent
 *   title="热力图"
 *   loading={false}
 *   option={heatmapOption}
 *   height="600px"
 * />
 * ```
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2025-12-15
 */

/**
 * 热力图配置对象
 * 用于生成展示二级助手调用热力分布的图表配置
 */
export const heatmapConfig = {
  /**
   * 获取热力图配置选项
   * @param data 热力图数据，包含不同时间段各助手的调用次数
   * @returns ECharts配置对象，用于渲染热力图
   */
  getOption: (data: any) => {
    const heatmap = data?.heatmap || []
    
    // 准备数据：提取所有助手名称
    const assistantNames = [...new Set(heatmap.map((item: any) => item.name))]
    
    // 准备数据：提取所有时间段并排序
    const timePeriods = [...new Set(heatmap.map((item: any) => item.time))]
    timePeriods.sort()

    // 创建热力图数据：转换为ECharts热力图所需格式 [timeIndex, assistantIndex, count]
    const chartData: number[][] = []
    heatmap.forEach((item: any) => {
      const assistantIndex = assistantNames.indexOf(item.name)
      const timeIndex = timePeriods.indexOf(item.time)
      chartData.push([timeIndex, assistantIndex, item.value])
    })

    return {
      tooltip: {
        position: 'top',
        formatter: function (params: any) {
          // 自定义提示框内容，显示时间段、助手名称和调用次数
          return `${timePeriods[params.value[0]]}<br/>${assistantNames[params.value[1]]}: ${params.value[2]}次调用`
        }
      },
      grid: {
        height: '70%',
        top: '10%',
        left: '15%',
        right: '15%',
        bottom: '10%'
      },
      xAxis: {
        type: 'category',
        data: timePeriods,
        splitArea: {
          show: true
        },
        axisLabel: {
          rotate: 45,
          fontSize: 10
        }
      },
      yAxis: {
        type: 'category',
        data: assistantNames,
        splitArea: {
          show: true
        },
        axisLabel: {
          fontSize: 12
        }
      },
      visualMap: {
        min: 0,
        // 设置最大值为数据中的最大值，默认为10
        max: chartData.length > 0 ? Math.max(...chartData.map((d) => d[2])) : 10,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: '3%',
        inRange: {
          // 热力图颜色渐变，从浅蓝色到深蓝色
          color: ['#f0f9ff', '#3b82f6']
        }
      },
      series: [
        {
          name: '调用次数',
          type: 'heatmap',
          data: chartData,
          label: {
            show: true,
            fontSize: 10
          },
          emphasis: {
            // 高亮效果：添加阴影
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          }
        }
      ]
    }
  }
}

/**
 * 趋势图配置对象
 * 用于生成展示总调用次数变化趋势的图表配置
 */
export const trendConfig = {
  /**
   * 获取趋势图配置选项
   * @param data 热力图数据，用于计算总调用次数趋势
   * @returns ECharts配置对象，用于渲染趋势图
   */
  getOption: (data: any) => {
    const heatmap = data?.heatmap || []
    
    // 准备数据：提取所有时间段并排序
    const timePeriods = [...new Set(heatmap.map((item: any) => item.time))]
    timePeriods.sort()

    // 按时间聚合所有助手的调用次数
    const aggregatedData: [string, number][] = timePeriods.map((time: unknown) => {
      const timeStr = String(time)
      const total = heatmap.reduce((sum: number, item: any) => {
        // 查找当前时间段的调用次数
        if (item.time === timeStr) {
          return sum + item.value
        }
        return sum
      }, 0)
      return [timeStr, total]
    })

    return {
      tooltip: {
        trigger: 'axis'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: aggregatedData.map((d) => d[0]),
        axisLabel: {
          rotate: 45,
          fontSize: 10
        }
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '总调用次数',
          type: 'line',
          data: aggregatedData.map((d) => d[1]),
          smooth: true, // 平滑曲线
          itemStyle: {
            color: '#3b82f6'
          },
          areaStyle: {
            // 渐变填充效果
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [{
                offset: 0,
                color: 'rgba(59, 130, 246, 0.3)'
              }, {
                offset: 1,
                color: 'rgba(59, 130, 246, 0.05)'
              }]
            }
          }
        }
      ]
    }
  }
}

/**
 * 词云图配置对象
 * 用于生成展示关键词分布的词云图配置
 */
export const wordCloudConfig = {
  /**
   * 获取词云图配置选项
   * @param data 关键词数据，包含关键词和出现频率
   * @returns ECharts配置对象，用于渲染词云图
   */
  getOption: (data: any) => {
    const keywords = data?.keywords || []
    
    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c}' // 显示关键词和频率
      },
      series: [
        {
          name: '关键词',
          type: 'wordCloud',
          shape: 'circle',
          left: 'center',
          top: 'center',
          width: '80%',
          height: '80%',
          sizeRange: [12, 60], // 关键词大小范围
          rotationRange: [-90, 90], // 旋转角度范围
          rotationStep: 45, // 旋转步长
          gridSize: 8, // 词间距
          drawOutOfBound: false,
          textStyle: {
            fontFamily: 'sans-serif',
            fontWeight: 'bold',
            // 随机颜色生成函数
            color: function () {
              return 'rgb(' + [
                Math.round(Math.random() * 160),
                Math.round(Math.random() * 160),
                Math.round(Math.random() * 160)
              ].join(',') + ')'
            }
          },
          emphasis: {
            focus: 'self',
            textStyle: {
              shadowBlur: 10,
              shadowColor: '#333'
            }
          },
          // 转换为词云图所需数据格式
          data: keywords.map((item: any) => ({
            name: item.word,
            value: item.frequency
          }))
        }
      ]
    }
  }
}

/**
 * 关键词柱状图配置对象
 * 用于生成展示TOP10关键词的柱状图配置
 */
export const keywordsBarConfig = {
  /**
   * 获取关键词柱状图配置选项
   * @param data 关键词数据，包含关键词和出现频率
   * @returns ECharts配置对象，用于渲染关键词柱状图
   */
  getOption: (data: any) => {
    const keywords = data?.keywords || []
    
    // 按词频排序，取前10个，并反转顺序以便从高到低排列
    const topKeywords = [...keywords]
      .sort((a: any, b: any) => b.frequency - a.frequency)
      .slice(0, 10)
      .reverse()

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow' // 阴影指示器
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'value' // 数值轴
      },
      yAxis: {
        type: 'category', // 分类轴
        data: topKeywords.map((item: any) => item.word),
        axisLabel: {
          fontSize: 12
        }
      },
      series: [
        {
          name: '关键词频率',
          type: 'bar',
          data: topKeywords.map((item: any) => item.frequency),
          itemStyle: {
            color: '#3b82f6'
          },
          label: {
            show: true,
            position: 'right',
            fontSize: 12
          }
        }
      ]
    }
  }
}

/**
 * 高频问题柱状图配置对象
 * 用于生成展示TOP10高频问题的柱状图配置
 */
export const topQuestionsBarConfig = {
  /**
   * 获取高频问题柱状图配置选项
   * @param data 高频问题数据，包含问题和提问频率
   * @returns ECharts配置对象，用于渲染高频问题柱状图
   */
  getOption: (data: any) => {
    const topQuestions = data?.top_questions || []
    
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow' // 阴影指示器
        },
        formatter: function (params: any) {
          // 显示问题和频率
          return `${params[0].name}<br/>频率: ${params[0].value}次`
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'value' // 数值轴
      },
      yAxis: {
        type: 'category', // 分类轴
        data: topQuestions.map((item: any) => {
          // 限制显示长度，超过20个字符显示省略号
          const question = item.question
          return question.length > 20 ? question.substring(0, 20) + '...' : question
        }),
        axisLabel: {
          fontSize: 10,
          interval: 0, // 显示所有标签
          rotate: 0 // 不旋转
        }
      },
      series: [
        {
          name: '提问频率',
          type: 'bar',
          data: topQuestions.map((item: any) => item.frequency),
          itemStyle: {
            color: '#10b981' // 绿色
          },
          label: {
            show: true,
            position: 'right',
            fontSize: 12
          }
        }
      ]
    }
  }
}
