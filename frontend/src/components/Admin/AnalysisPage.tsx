/**
 * @file AnalysisPage.tsx
 * @description 数据分析页面组件，提供热力图分析和关键词分析功能
 * 
 * @component AnalysisPage
 * @purpose 作为数据分析模块的主页面，整合热力分析和关键词分析功能，通过选项卡切换
 * 
 * @features
 * - 选项卡导航：支持在热力分析和关键词分析之间切换
 * - 响应式设计：适配不同屏幕尺寸
 * - 组件复用：集成现有的HeatmapAnalysis和KeywordsAnalysis组件
 * 
 * @dependencies
 * - React Hooks: useState用于管理选项卡状态
 * - components/Admin/HeatmapAnalysis: 热力图分析组件
 * - components/Admin/KeywordsAnalysis: 关键词分析组件
 * 
 * @usage
 * ```tsx
 * // 在路由配置中使用
 * <Route path="/admin/analysis" element={<AnalysisPage />} />
 * ```
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2025-12-15
 */

import React, { useState } from 'react'
import HeatmapAnalysis from './HeatmapAnalysis'
import KeywordsAnalysis from './KeywordsAnalysis'

/**
 * 数据分析页面组件
 * 提供热力图分析和关键词分析功能，通过选项卡进行切换
 */
const AnalysisPage: React.FC = () => {
  /**
   * 当前激活的选项卡ID
   * - 'heatmap': 热力分析选项卡
   * - 'keywords': 关键词分析选项卡
   */
  const [activeTab, setActiveTab] = useState<'heatmap' | 'keywords'>('heatmap')

  /**
   * 选项卡配置列表
   * 包含选项卡的ID和显示标签
   */
  const tabs = [
    { id: 'heatmap', label: '热力分析' },
    { id: 'keywords', label: '关键词分析' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => window.location.href = '/admin'}
            className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors flex items-center space-x-1"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span>返回</span>
          </button>
          <div>
            <h2 className="text-3xl font-bold text-gray-900">数据分析</h2>
            <p className="text-sm text-gray-500 mt-1">查看系统数据热力分析和关键词统计</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-200">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-4 px-6 text-base font-medium transition-all duration-300 border-b-2 ${activeTab === tab.id
                ? 'border-blue-500 text-blue-600 bg-blue-50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 transition-all duration-300 ease-in-out">
          {activeTab === 'heatmap' && <HeatmapAnalysis />}
          {activeTab === 'keywords' && <KeywordsAnalysis />}
        </div>
      </div>
    </div>
  )
}

export default AnalysisPage
