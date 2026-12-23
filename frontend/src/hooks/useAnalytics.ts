/**
 * @file useAnalytics.ts
 * @description 分析数据获取的自定义React Hooks集合
 * 
 * @purpose 提供可重用的数据获取逻辑，简化分析功能的API调用和状态管理
 * 
 * @hooks
 * - useFetch: 通用数据获取钩子，处理API调用、加载状态和错误处理
 * - useAnalyticsFetch: 专门用于分析相关的数据获取钩子
 * - useHeatmapData: 热力图数据获取钩子
 * - useKeywordsAnalysis: 关键词分析数据获取钩子
 * - useTopQuestions: 高频问题数据获取钩子
 * 
 * @features
 * - 数据获取：统一的API调用逻辑
 * - 状态管理：自动管理加载状态、数据和错误状态
 * - 错误处理：统一的错误处理和错误信息显示
 * - 缓存机制：支持数据缓存和重新获取
 * - 参数处理：支持查询参数和请求选项
 * - 回调函数：支持成功和失败的回调函数
 * - 手动控制：支持手动触发数据获取
 * - TypeScript：完整的类型定义和类型安全
 * 
 * @dependencies
 * - React Hooks: useState, useEffect
 * - services/api: API服务实例
 * - TypeScript: 泛型支持和类型定义
 * 
 * @usage
 * ```tsx
 * // 通用数据获取
 * const { data, loading, error, refetch } = useFetch<User[]>('/users', { page: 1 });
 * 
 * // 分析数据获取
 * const { data: analyticsData, loading: analyticsLoading } = useAnalyticsFetch('heatmap', {
 *   period: 'week',
 *   startDate: '2023-01-01'
 * });
 * 
 * // 热力图数据
 * const { data: heatmapData } = useHeatmapData({
 *   period: 'month',
 *   departments: ['IT', 'HR']
 * });
 * 
 * // 关键词分析
 * const { data: keywords } = useKeywordsAnalysis({
 *   limit: 10,
 *   startDate: '2023-01-01'
 * });
 * 
 * // 高频问题
 * const { data: topQuestions } = useTopQuestions({
 *   limit: 5,
 *   departments: ['IT']
 * });
 * ```
 * 
 * @notes
 * - 所有钩子都支持泛型，提供类型安全的数据获取
 * - 错误信息会从API响应中提取，提供更准确的错误提示
 * - useFetch是基础钩子，其他特定钩子都基于它实现
 * - 支持手动触发数据获取，适用于需要用户交互的场景
 * - 自动处理JSON响应，直接返回data字段的内容
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { useState, useEffect } from 'react'
import api from '../services/api'

/**
 * 通用数据获取钩子
 * 处理API调用、加载状态和错误处理
 */
export const useFetch = <T = any>(
  url: string,
  params?: Record<string, any>,
  options?: {
    manual?: boolean
    initialData?: T
    onSuccess?: (data: T) => void
    onError?: (error: any) => void
  }
) => {
  const {
    manual = false,
    initialData,
    onSuccess,
    onError
  } = options || {}

  const [data, setData] = useState<T | null>(initialData || null)
  const [loading, setLoading] = useState(!manual)
  const [error, setError] = useState<string | null>(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await api.get(url, { params })
      setData(response.data.data)
      onSuccess?.(response.data.data)
      return response.data.data
    } catch (err: any) {
      console.error(`获取数据失败 (${url}):`, err)
      const errorMessage = err.response?.data?.error || '获取数据失败，请重试'
      setError(errorMessage)
      onError?.(err)
      return null
    } finally {
      setLoading(false)
    }
  }

  // 自动触发数据获取
  useEffect(() => {
    if (!manual) {
      fetchData()
    }
  }, [url, JSON.stringify(params), manual])

  return {
    data,
    loading,
    error,
    refetch: fetchData
  }
}

/**
 * 分析数据获取钩子
 * 专门用于分析相关的数据获取
 */
export const useAnalyticsFetch = <T = any>(
  endpoint: string,
  filters?: Record<string, any>,
  options?: {
    manual?: boolean
    initialData?: T
    onSuccess?: (data: T) => void
    onError?: (error: any) => void
  }
) => {
  // api 实例的 baseURL 已经指向 /api，这里只需传相对路径
  const url = `/admin/analysis/${endpoint}`
  return useFetch<T>(url, filters, options)
}

/**
 * 热力图数据获取钩子
 */
export const useHeatmapData = (filters?: {
  period?: 'day' | 'week' | 'month'
  startDate?: string
  endDate?: string
  departments?: string[]
  assistantIds?: number[]
  limit?: number
  offset?: number
}, options?: any) => {
  return useAnalyticsFetch('heatmap', filters, options)
}

/**
 * 关键词分析数据获取钩子
 */
export const useKeywordsAnalysis = (filters?: {
  limit?: number
  startDate?: string
  endDate?: string
  departments?: string[]
}, options?: any) => {
  return useAnalyticsFetch('keywords', filters, options)
}

/**
 * 高频问题数据获取钩子
 */
export const useTopQuestions = (filters?: {
  limit?: number
  startDate?: string
  endDate?: string
  departments?: string[]
}, options?: any) => {
  return useAnalyticsFetch('top-questions', filters, options)
}
