/**
 * @file ChartComponent.tsx
 * @description 通用图表组件集合，提供数据可视化和筛选功能
 * 
 * @purpose 为应用程序提供可重用的图表组件，简化数据可视化实现
 * 
 * @components
 * - ChartComponent: 基础图表组件，处理图表渲染和状态显示
 * - DataFetchingChart: 带数据获取功能的图表组件，处理数据加载和错误处理
 * - FilterBar: 筛选栏组件，用于统一筛选条件的样式和布局
 * 
 * @features
 * - 图表渲染：基于ECharts的图表渲染功能
 * - 加载状态：提供数据加载时的视觉反馈
 * - 错误处理：显示错误信息和重试功能
 * - 响应式设计：支持自定义尺寸和响应式布局
 * - 数据获取：自动处理数据加载和状态管理
 * - 筛选功能：提供统一的筛选条件布局
 * - 可定制性：支持自定义样式和配置
 * 
 * @dependencies
 * - React Hooks: useState, useEffect
 * - echarts-for-react: ECharts的React封装库
 * - TypeScript: 类型定义和接口
 * 
 * @usage
 * ```tsx
 * // 基础图表组件
 * <ChartComponent 
 *   title="销售数据"
 *   loading={false}
 *   option={chartOption}
 *   height="400px"
 *   width="100%"
 * />
 * 
 * // 带数据获取的图表组件
 * <DataFetchingChart 
 *   title="用户统计"
 *   fetchData={() => fetchUserStats()}
 *   getChartOption={(data) => formatChartData(data)}
 * />
 * 
 * // 筛选栏组件
 * <FilterBar>
 *   <DatePicker />
 *   <Select />
 *   <Button>查询</Button>
 * </FilterBar>
 * ```
 * 
 * @notes
 * - 图表组件基于ECharts，支持所有ECharts图表类型
 * - 数据获取组件会自动处理加载和错误状态
 * - 筛选栏组件使用Flexbox布局，支持响应式设计
 * - 所有组件都支持自定义className进行样式扩展
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useState, useEffect } from 'react'
import ReactECharts from 'echarts-for-react'

interface ChartComponentProps {
  title: string
  loading: boolean
  option: any
  height?: string | number
  width?: string | number
  className?: string
  error?: string | null
  onRetry?: () => void
}

/**
 * 公共图表组件
 * 处理数据加载、图表配置和响应式设计
 */
export const ChartComponent: React.FC<ChartComponentProps> = ({
  title,
  loading,
  option,
  height = '400px',
  width = '100%',
  className = '',
  error = null,
  onRetry
}) => {
  return (
    <div className={`bg-white p-6 rounded-xl shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl ${className}`}>
      <h3 className="text-xl font-bold text-gray-900 mb-5 pb-2 border-b border-gray-100">{title}</h3>
      {loading ? (
        <div className="flex justify-center items-center" style={{ height }}>
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      ) : error ? (
        <div className="flex flex-col justify-center items-center text-center p-8" style={{ height }}>
          <div className="text-red-500 mb-4 text-lg font-medium">
            <svg className="w-16 h-16 mx-auto mb-3 text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
            </svg>
            {error}
          </div>
          {onRetry && (
            <button
              className="mt-2 px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all duration-300 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              onClick={onRetry}
            >
              <span className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                </svg>
                重试
              </span>
            </button>
          )}
        </div>
      ) : (
        <div className="transition-opacity duration-300 ease-in-out">
          <ReactECharts
            option={option}
            style={{ height, width }}
            opts={{ renderer: 'canvas' }}
          />
        </div>
      )}
    </div>
  )
}

interface DataFetchingChartProps {
  title: string
  fetchData: () => Promise<any>
  getChartOption: (data: any) => any
  height?: string | number
  width?: string | number
  className?: string
}

/**
 * 带数据获取的图表组件
 * 处理数据加载、错误处理和图表渲染
 */
export const DataFetchingChart: React.FC<DataFetchingChartProps> = ({
  title,
  fetchData,
  getChartOption,
  height = '400px',
  width = '100%',
  className = ''
}) => {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        setError(null)
        const result = await fetchData()
        setData(result)
      } catch (err) {
        console.error('获取图表数据失败:', err)
        setError('获取图表数据失败，请重试')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [fetchData])

  const chartOption = data ? getChartOption(data) : {}

  return (
    <div className={`bg-white p-4 rounded-lg shadow-sm border border-gray-200 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-800 mb-4">{title}</h3>
      {loading ? (
        <div className="flex justify-center items-center" style={{ height }}>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : error ? (
        <div className="flex justify-center items-center text-red-600" style={{ height }}>
          {error}
        </div>
      ) : (
        <ReactECharts
          option={chartOption}
          style={{ height, width }}
        />
      )}
    </div>
  )
}

interface FilterBarProps {
  children: React.ReactNode
}

/**
 * 公共筛选栏组件
 * 用于统一筛选条件的样式和布局
 */
export const FilterBar: React.FC<FilterBarProps> = ({ children }) => {
  return (
    <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
      {children}
    </div>
  )
}
