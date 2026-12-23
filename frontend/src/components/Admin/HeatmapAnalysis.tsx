/**
 * @file HeatmapAnalysis.tsx
 * @description 热力图分析组件，用于展示二级助手调用情况的热力图和趋势图
 * 
 * @component HeatmapAnalysis
 * @purpose 可视化展示二级助手的调用分布和趋势，支持按日、周、月切换时间周期
 * 
 * @features
 * - 时间周期切换：支持按日、周、月查看数据
 * - 热力图展示：直观展示不同助手在不同时间段的调用频率
 * - 趋势图展示：显示总调用次数的变化趋势
 * - 加载状态管理：显示数据加载中状态
 * - 错误处理：显示错误信息并支持重试
 * - 响应式设计：适配不同屏幕尺寸
 * 
 * @dependencies
 * - React Hooks: useState用于管理时间周期
 * - components/Common/ChartComponent: 图表组件
 * - hooks/useAnalytics: 自定义数据获取钩子
 * - utils/chartConfig: 图表配置工具
 * 
 * @usage
 * ```tsx
 * // 在AnalysisPage中使用
 * <HeatmapAnalysis />
 * ```
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2025-12-15
 */

import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChartComponent, FilterBar } from '../Common/ChartComponent'
import { useHeatmapData } from '../../hooks/useAnalytics'
import { heatmapConfig, trendConfig } from '../../utils/chartConfig'

/**
 * 热力图分析组件
 * 用于展示二级助手调用情况的热力图和趋势图
 */
const HeatmapAnalysis: React.FC = () => {
  /**
   * 时间周期选择
   * - 'day': 按日统计
   * - 'week': 按周统计
   * - 'month': 按月统计
   */
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day')
  
  /**
   * 使用自定义钩子获取热力图数据
   * @param period 时间周期
   * @returns 热力图数据、加载状态、错误信息和重试函数
   */
  const { data: heatmapData, loading, error, refetch } = useHeatmapData({
    period
  })

  return (
    <div className="space-y-8">
      <FilterBar>
        <div className="flex items-center gap-4">
          <label className="text-base font-semibold text-gray-800">时间周期:</label>
          <select
            value={period} // 绑定当前选中的时间周期
            onChange={(e) => setPeriod(e.target.value as 'day' | 'week' | 'month')} // 切换时间周期
            className="border border-gray-300 rounded-lg px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm transition-all duration-300"
          >
            <option value="day">按日统计</option>
            <option value="week">按周统计</option>
            <option value="month">按月统计</option>
          </select>
        </div>
      </FilterBar>

      {/* 热力图展示 */}
      <ChartComponent
        title="二级助手调用热力图" // 图表标题
        loading={loading} // 加载状态
        option={heatmapConfig.getOption(heatmapData)} // 热力图配置选项
        height="650px" // 图表高度
        error={error} // 错误信息
        onRetry={refetch} // 重试函数
        className="rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-shadow duration-300"
      />

      {/* 趋势图展示 */}
      <ChartComponent
        title="总调用次数趋势" // 图表标题
        loading={loading} // 加载状态
        option={trendConfig.getOption(heatmapData)} // 趋势图配置选项
        height="450px" // 图表高度
        error={error} // 错误信息
        onRetry={refetch} // 重试函数
        className="rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-shadow duration-300"
      />
    </div>
  )
}

export default HeatmapAnalysis
