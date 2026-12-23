import api from './api'
import { ApiResponse, Log, LoginLog, LoginStats } from '../types'

export interface LoginLogResponse {
  success: boolean
  data: {
    logs: LoginLog[]
    total: number
    page: number
    limit: number
  }
  error?: string
  message?: string
}
export interface ExportLoginLogsParams {
  start_date?: string
  end_date?: string
}

export interface GetLogsParams {
  page?: number
  limit?: number
  user_id?: string
  department_id?: string
  start_date?: string
  end_date?: string
  sort?: string
  order?: 'asc' | 'desc'
}

export interface GetLoginStatsParams {
  department_id?: string
  start_date?: string
  end_date?: string
  group_by?: 'day' | 'hour' | 'week' | 'month'
}

const logService = {
  async getLoginLogs(params: {
    page?: number
    limit?: number
    start_date?: string
    end_date?: string
    user_id?: string
  }) {
    const res = await api.get<LoginLogResponse>('/logs/login', { params })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取登录日志失败')
    }
    return res.data.data
  },

  async getLoginLogById(id: string) {
    const res = await api.get<ApiResponse<LoginLog>>(`/logs/login/${id}`)
    if (!res.data.success) {
      throw new Error(res.data.error || '获取登录日志详情失败')
    }
    return res.data.data
  },

  async exportLoginLogs(startDate?: string, endDate?: string) {
    const params: ExportLoginLogsParams = {}
    if (startDate) params.start_date = startDate
    if (endDate) params.end_date = endDate

    const res = await api.get('/logs/login/export', {
      params,
      responseType: 'blob'
    })

    return res.data
  },

  async getLogs(params: GetLogsParams = {}) {
    const res = await api.get<ApiResponse<{ logs: Log[]; pagination: { page: number; limit: number; total: number; pages: number } }>>('/logs', { params })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取日志列表失败')
    }
    return res.data.data
  },

  async getLogById(id: string) {
    const res = await api.get<ApiResponse<Log>>(`/logs/${id}`)
    if (!res.data.success) {
      throw new Error(res.data.error || '获取日志详情失败')
    }
    return res.data.data
  },

  async getLoginStats(params: GetLoginStatsParams = {}) {
    const res = await api.get<ApiResponse<LoginStats>>('/logs/stats/login', { params })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取登录统计失败')
    }
    return res.data.data
  }
}

export default logService