/**
 * @file toolService.ts
 * @description 工具管理服务，处理工具的增删改查和测试
 */

import api from './api'
import { ApiResponse } from '../types'
import { Tool, ToolLogResponse } from '../types/tool'

const toolService = {
  /**
   * 获取所有工具列表
   * @param params - 分页和搜索参数
   */
  async getAllTools(params?: { page?: number; limit?: number; search?: string }) {
    const res = await api.get<ApiResponse<{ tools: Tool[]; pagination: { page: number; limit: number; total: number; pages: number } }>>('/tools', { params })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取工具列表失败')
    }
    return res.data.data
  },

  /**
   * 获取激活的工具列表
   */
  async getActiveTools() {
    const res = await api.get<ApiResponse<Tool[]>>('/tools/active')
    if (!res.data.success) {
      throw new Error(res.data.error || '获取激活工具失败')
    }
    return res.data.data || []
  },

  /**
   * 获取工具使用日志
   * @param params - 日志查询参数
   */
  async getUsageLogs(params?: { page?: number; limit?: number; toolId?: string }) {
    const res = await api.get<ToolLogResponse>('/tools/logs', { params })
    if (!res.data.success) {
      throw new Error(res.data.error || '获取使用日志失败')
    }
    return res.data.data
  },

  /**
   * 获取工具详情
   * @param id - 工具ID
   */
  async getToolById(id: string) {
    const res = await api.get<ApiResponse<Tool>>(`/tools/${id}`)
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.error || '获取工具详情失败')
    }
    return res.data.data
  },

  /**
   * 创建工具
   * @param data - 工具数据
   */
  async createTool(data: any) {
    const res = await api.post<ApiResponse<Tool>>('/tools', data)
    if (!res.data.success) {
      throw new Error(res.data.error || '创建工具失败')
    }
    return res.data.data
  },

  /**
   * 更新工具
   * @param id - 工具ID
   * @param data - 更新数据
   */
  async updateTool(id: string, data: any) {
    const res = await api.put<ApiResponse<Tool>>(`/tools/${id}`, data)
    if (!res.data.success) {
      throw new Error(res.data.error || '更新工具失败')
    }
    return res.data.data
  },

  /**
   * 删除工具
   * @param id - 工具ID
   */
  async deleteTool(id: string) {
    const res = await api.delete<ApiResponse>(`/tools/${id}`)
    if (!res.data.success) {
      throw new Error(res.data.error || '删除工具失败')
    }
  },

  /**
   * 测试工具连接
   * @param id - 工具ID
   */
  async testToolConnection(id: string) {
    const res = await api.post<ApiResponse>(`/tools/${id}/test`)
    return res.data
  },
}

export default toolService
