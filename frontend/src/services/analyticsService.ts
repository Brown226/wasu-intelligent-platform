/**
 * @file analyticsService.ts
 * @description 数据分析服务，处理热力图、关键词、热门问题等数据分析
 */

import api from './api'
import { ApiResponse } from '../types'
import { HeatmapData, KeywordAnalysis, TopQuestion, DatabaseTable } from '../types/analytics'

const analyticsService = {
  /**
   * 获取热力图数据
   * @param params - 时间范围参数
   */
  async getHeatmapData(params?: { startDate?: string; endDate?: string }) {
    const res = await api.get<ApiResponse<HeatmapData[]>>('/admin/analysis/heatmap', { params })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取热力图数据失败')
    }
    return res.data.data || []
  },

  /**
   * 获取关键词分析
   * @param params - 查询参数
   */
  async getKeywordsAnalysis(params?: { limit?: number; startDate?: string; endDate?: string }) {
    const res = await api.get<ApiResponse<KeywordAnalysis[]>>('/admin/analysis/keywords', { params })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取关键词分析失败')
    }
    return res.data.data || []
  },

  /**
   * 获取热门问题
   * @param params - 查询参数
   */
  async getTopQuestions(params?: { limit?: number; startDate?: string; endDate?: string }) {
    const res = await api.get<ApiResponse<TopQuestion[]>>('/admin/analysis/top-questions', { params })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取热门问题失败')
    }
    return res.data.data || []
  },

  /**
   * 获取数据库表信息
   */
  async getDatabaseTables() {
    const res = await api.get<ApiResponse<DatabaseTable[]>>('/admin/analysis/tables')
    if (!res.data.success) {
      throw new Error(res.data.error || '获取数据库表信息失败')
    }
    return res.data.data || []
  },
}

export default analyticsService
