import api from './api'
import { ApiResponse } from '../types'

export interface LoginLog {
  id: string
  user_id: string
  username: string
  display_name: string
  ip_address: string
  login_time: string
  logout_time: string
  user_agent: string
}

export interface LoginLogResponse {
  success: boolean
  data: {
    logs: LoginLog[]
    total: number
    page: number
    limit: number
  }
  error?: string
}
export interface ExportLoginLogsParams {
  start_date?: string
  end_date?: string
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
  }
}

export default logService