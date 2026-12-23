import api from './api'
import { ApiResponse, PrimaryAssistant, SecondaryAssistant, User, Department } from '../types'

export interface ConversationLog {
  id: string
  user_id: string
  username: string
  display_name: string
  department_id: number
  department_name: string
  department_code: string
  secondary_assistant_id: string
  secondary_assistant_name: string
  platform: string
  message_content: string
  response_content: string
  created_at: string
}

export interface ConversationLogResponse {
  success: boolean
  data: {
    logs: ConversationLog[]
    pagination: {
      page: number
      limit: number
      total: number
      pages: number
    }
  }
  error?: string
  message?: string
}

export interface Department {
  id: number
  name: string
  code: string
  description?: string
  parent_id?: number
  is_active: boolean
  created_at: string
  updated_at: string
  parent_name?: string
}

export interface GetConversationLogsParams {
  page?: number
  limit?: number
  user_id?: string
  department_ids?: number[]
  platform?: string
  secondary_assistant_id?: string
  start_date?: string
  end_date?: string
  username?: string
  sort_by?: string
  sort_order?: 'ASC' | 'DESC'
}

const adminService = {
  // Primary Assistant Management
  async getPrimaryAssistants() {
    const res = await api.get<ApiResponse<PrimaryAssistant[]>>('/assistants/primary')
    if (!res.data.success) {
      throw new Error(res.data.error || '获取主要助手失败')
    }
    return res.data.data || []
  },

  async createPrimaryAssistant(data: Partial<PrimaryAssistant>) {
    const res = await api.post<ApiResponse<PrimaryAssistant>>('/assistants/primary', data)
    if (!res.data.success) {
      throw new Error(res.data.error || '创建主要助手失败')
    }
    return res.data.data
  },

  async updatePrimaryAssistant(id: string, data: Partial<PrimaryAssistant>) {
    const res = await api.put<ApiResponse<PrimaryAssistant>>(`/assistants/primary/${id}`, data)
    if (!res.data.success) {
      throw new Error(res.data.error || '更新主要助手失败')
    }
    return res.data.data
  },

  async deletePrimaryAssistant(id: string) {
    const res = await api.delete<ApiResponse>(`/assistants/primary/${id}`)
    if (!res.data.success) {
      throw new Error(res.data.error || '删除主要助手失败')
    }
  },

  // Secondary Assistant Management
  async listSecondaryAssistants() {
    const res = await api.get<ApiResponse<{ assistants: SecondaryAssistant[] }>>('/assistants/secondary/admin')
    if (!res.data.success) {
      throw new Error(res.data.error || '获取次要助手列表失败')
    }
    return res.data
  },

  async createSecondaryAssistant(data: any) {
    const res = await api.post<ApiResponse>('/assistants/secondary', data)
    if (!res.data.success) {
      throw new Error(res.data.error || '创建次要助手失败')
    }
    return res.data
  },

  async updateSecondaryAssistant(id: string, data: any) {
    const res = await api.put<ApiResponse>(`/assistants/secondary/${id}/config`, data)
    if (!res.data.success) {
      throw new Error(res.data.error || '更新次要助手失败')
    }
    return res.data
  },

  async getSecondaryAssistantById(id: string) {
    const res = await api.get<ApiResponse<SecondaryAssistant>>(`/assistants/secondary/${id}`)
    if (!res.data.success) {
      throw new Error(res.data.error || '获取次要助手详情失败')
    }
    return res.data.data
  },

  async deleteSecondaryAssistant(id: string) {
    const res = await api.delete<ApiResponse>(`/assistants/secondary/${id}`)
    if (!res.data.success) {
      throw new Error(res.data.error || '删除次要助手失败')
    }
  },

  async triggerTestConnection(id: string) {
    const res = await api.post<ApiResponse>(`/assistants/secondary/${id}/test`)
    return res.data
  },

  async getSecondaryAssistantSyncStatus(id: string) {
    const res = await api.get<ApiResponse>(`/assistants/secondary/${id}/sync-status`)
    if (!res.data.success) {
      throw new Error(res.data.error || '获取同步状态失败')
    }
    return res.data
  },

  // User Management
  async getUsers() {
    const res = await api.get<ApiResponse<{ users: User[] }>>('/users')
    if (!res.data.success) {
      throw new Error(res.data.error || '获取用户列表失败')
    }
    return res.data.data?.users || []
  },

  async createUser(userData: any) {
    const res = await api.post<ApiResponse<User>>('/users', userData)
    if (!res.data.success) {
      throw new Error(res.data.error || '创建用户失败')
    }
    return res.data.data
  },

  async updateUser(id: string, userData: any) {
    const res = await api.put<ApiResponse<User>>(`/users/${id}`, userData)
    if (!res.data.success) {
      throw new Error(res.data.error || '更新用户失败')
    }
    return res.data.data
  },

  async deleteUser(id: string) {
    const res = await api.delete<ApiResponse>(`/users/${id}`)
    if (!res.data.success) {
      throw new Error(res.data.error || '删除用户失败')
    }
  },

  async resetPassword(id: string) {
    const res = await api.post<ApiResponse>(`/users/${id}/reset-password`)
    if (!res.data.success) {
      throw new Error(res.data.error || '密码重置失败')
    }
  },

  async disableUser(id: string, disable: boolean) {
    const res = await api.put<ApiResponse>(`/users/${id}/status`, { is_active: !disable })
    if (!res.data.success) {
      throw new Error(res.data.error || (disable ? '禁用用户失败' : '启用用户失败'))
    }
  },

  async batchResetPassword(userIds: string[]) {
    const res = await api.post<ApiResponse>(`/users/batch/reset-password`, { user_ids: userIds })
    if (!res.data.success) {
      throw new Error(res.data.error || '批量密码重置失败')
    }
  },

  async batchDisableUser(userIds: string[], disable: boolean) {
    const res = await api.put<ApiResponse>(`/users/batch/status`, { user_ids: userIds, is_active: !disable })
    if (!res.data.success) {
      throw new Error(res.data.error || (disable ? '批量禁用失败' : '批量启用失败'))
    }
  },

  // Conversation Logs
  async getConversationLogs(params: GetConversationLogsParams) {
    const res = await api.get<ConversationLogResponse>('/logs/conversation', { params })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取对话日志失败')
    }
    return res.data
  },

  // Departments
  async getDepartments() {
    const res = await api.get<ApiResponse<{
      departments: Department[]
      pagination: {
        page: number
        limit: number
        total: number
        pages: number
      }
    }>>('/departments')
    if (!res.data.success) {
      throw new Error(res.data.error || '获取部门列表失败')
    }
    const departments = res.data.data?.departments || []
    return departments.map(dept => ({
      id: dept.id,
      name: dept.name,
      code: dept.code
    }))
  },

  async getDepartmentTree() {
    const res = await api.get<ApiResponse<Department[]>>('/departments/tree')
    if (!res.data.success) {
      throw new Error(res.data.error || '获取部门树失败')
    }
    return res.data.data || []
  },

}

export default adminService
