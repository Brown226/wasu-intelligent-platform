/**
 * @file KeywordsAnalysis.tsx
 * @description 关键词分析组件，用于展示用户提问中的关键词和高频问题
 * 
 * @component KeywordsAnalysis
 * @purpose 可视化展示用户提问中的关键词分布和高频问题，支持调整关键词数量
 * 
 * @features
 * - 关键词数量调整：支持设置显示的关键词数量
 * - 词云图展示：直观展示关键词的出现频率
 * - 关键词柱状图：展示TOP10关键词
 * - 高频问题TOP10：展示用户最常问的问题，包括图表和表格两种形式
 * - 加载状态管理：显示数据加载中状态
 * - 错误处理：显示错误信息并支持重试
 * - 响应式设计：适配不同屏幕尺寸
 * 
 * @dependencies
 * - React Hooks: useState用于管理关键词数量
 * - components/Common/ChartComponent: 图表组件
 * - hooks/useAnalytics: 自定义数据获取钩子
 * - utils/chartConfig: 图表配置工具
 * 
 * @usage
 * ```tsx
 * // 在AnalysisPage中使用
 * <KeywordsAnalysis />
 * ```
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2025-12-15
 */

import React, { useState } from 'react'
import { ChartComponent, FilterBar } from '../Common/ChartComponent'
import { useKeywordsAnalysis, useTopQuestions } from '../../hooks/useAnalytics'
import { wordCloudConfig, keywordsBarConfig, topQuestionsBarConfig } from '../../utils/chartConfig'

/**
 * 关键词分析组件
 * 用于展示用户提问中的关键词和高频问题
 */
const KeywordsAnalysis: React.FC = () => {
  /**
   * 显示的关键词数量
   * 可选值：10, 20, 30, 50
   */
  const [limit, setLimit] = useState(20)
  
  /**
   * 使用自定义钩子获取关键词数据
   * @param limit 关键词数量
   * @returns 关键词数据、加载状态、错误信息和重试函数
   */
  const { data: keywordsData, loading: keywordsLoading, error: keywordsError, refetch: refetchKeywords } = useKeywordsAnalysis({
    limit
  })
  
  /**
   * 使用自定义钩子获取高频问题数据
   * @param limit 问题数量限制（固定为10）
   * @returns 高频问题数据、加载状态、错误信息和重试函数
   */
  const { data: topQuestionsData, loading: questionsLoading, error: questionsError, refetch: refetchQuestions } = useTopQuestions({
    limit: 10
  })
  
  /**
   * 合并加载状态
   * 当关键词或高频问题任一处加载中时，整体显示加载状态
   */
  const loading = keywordsLoading || questionsLoading
  
  /**
   * 关键词图表错误信息
   * 如果关键词数据为空，显示"暂无关键词数据"
   */
  const keywordsChartError = keywordsError || (keywordsData && !keywordsData.keywords?.length ? '暂无关键词数据' : null)
  
  /**
   * 高频问题图表错误信息
   * 如果高频问题数据为空，显示"暂无高频问题数据"
   */
  const questionsChartError = questionsError || (topQuestionsData && !topQuestionsData.top_questions?.length ? '暂无高频问题数据' : null)

  return (
    <div className="space-y-8">
      {/* 筛选条件区域 */}
      <FilterBar>
        <div className="flex items-center gap-4">
          <label className="text-base font-semibold text-gray-800">关键词数量:</label>
          <select
            value={limit} // 绑定当前选中的关键词数量
            onChange={(e) => setLimit(Number(e.target.value))} // 切换关键词数量
            className="border border-gray-300 rounded-lg px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm transition-all duration-300"
          >
            <option value={10}>10个关键词</option>
            <option value={20}>20个关键词</option>
            <option value={30}>30个关键词</option>
            <option value={50}>50个关键词</option>
          </select>
        </div>
      </FilterBar>

      {/* 关键词词云图 */}
      <ChartComponent
        title="关键词词云" // 图表标题
        loading={loading} // 加载状态
        option={wordCloudConfig.getOption(keywordsData)} // 词云图配置选项
        height="550px" // 图表高度
        error={keywordsChartError} // 错误信息
        onRetry={refetchKeywords} // 重试函数
        className="rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-shadow duration-300"
      />

      {/* 关键词柱状图和高频问题区域 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 关键词柱状图 */}
        <ChartComponent
          title="TOP10 关键词" // 图表标题
          loading={loading} // 加载状态
          option={keywordsBarConfig.getOption(keywordsData)} // 关键词柱状图配置选项
          height="450px" // 图表高度
          error={keywordsChartError} // 错误信息
          onRetry={refetchKeywords} // 重试函数
          className="rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-shadow duration-300"
        />

        {/* 高频问题TOP10 */}
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-shadow duration-300">
          <h3 className="text-xl font-bold text-gray-900 mb-6 pb-2 border-b border-gray-100">高频问题TOP10</h3>
          
          {/* 加载状态 */}
          {loading ? (
            <div className="flex justify-center items-center h-96">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* 高频问题柱状图 */}
              <ChartComponent
                title="" // 无标题
                loading={false} // 非加载状态
                option={topQuestionsBarConfig.getOption(topQuestionsData)} // 高频问题柱状图配置选项
                height="320px" // 图表高度
                className="p-0 border-0 shadow-none" // 自定义样式，移除默认边距和边框
                error={questionsChartError} // 错误信息
                onRetry={refetchQuestions} // 重试函数
              />
              
              {/* 高频问题表格 */}
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">排名</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">问题内容</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">频率</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {/* 渲染高频问题列表 */}
                    {(topQuestionsData?.top_questions || []).map((question: any, index: number) => (
                      <tr key={index} className="hover:bg-purple-50 transition-colors duration-200">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${index < 3 ? 'bg-purple-500 text-white' : 'bg-gray-100 text-gray-800'}`}>
                            {index + 1}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">{question.question}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-purple-600">{question.frequency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default KeywordsAnalysis
