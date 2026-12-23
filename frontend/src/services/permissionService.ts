/**
 * @file permissionService.ts
 * @description 权限管理服务，处理部门权限的获取、更新和重置
 * 
 * @purpose 提供部门与AI助手权限管理的API服务，支持权限配置的增删改查
 * 
 * @features
 * - 权限获取：获取所有部门、助手和当前权限配置
 * - 权限更新：批量更新部门对助手的访问权限
 * - 权限重置：重置为默认权限配置
 * - 错误处理：统一的错误处理和错误提示
 * - 类型安全：完整的TypeScript类型定义
 * - API响应验证：验证API响应的成功状态
 * 
 * @methods
 * - getPermissions: 获取权限配置数据
 * - updatePermissions: 批量更新权限配置
 * - resetDefaultPermissions: 重置为默认权限
 * 
 * @dependencies
 * - api: 基础API实例
 * - types: ApiResponse, DepartmentPermission, Department, PrimaryAssistant类型定义
 * 
 * @usage
 * ```typescript
 * import permissionService from '../services/permissionService'
 * 
 * // 获取权限配置
 * const { departments, assistants, permissions } = await permissionService.getPermissions();
 * 
 * // 更新权限配置
 * await permissionService.updatePermissions({
 *   'IT部门': {
 *     '1': true,  // 允许访问助手1
 *     '2': false  // 禁止访问助手2
 *   },
 *   'HR部门': {
 *     '1': false,
 *     '2': true
 *   }
 * });
 * 
 * // 重置为默认权限
 * await permissionService.resetDefaultPermissions();
 * ```
 * 
 * @notes
 * - 权限数据采用嵌套对象结构：permissions[departmentId][assistantId]
 * - 所有方法都会验证API响应的success字段
 * - 错误信息会从API响应中提取并提供详细的错误提示
 * - 权限更新采用批量操作，提高效率
 * - 重置操作会将所有权限恢复为系统默认值
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import api from './api'
import { ApiResponse, DepartmentPermission, Department, PrimaryAssistant } from '../types'

const permissionService = {
  async getPermissions() {
    const response = await api.get<ApiResponse<{ departments: Department[], assistants: PrimaryAssistant[], permissions: Record<string, Record<string, boolean>> }>>('/permissions')
    if (!response.data.success || !response.data.data) {
      throw new Error(response.data.error || '获取权限配置失败')
    }
    return response.data.data
  },

  async getUserPermissions() {
    const response = await api.get<ApiResponse<PrimaryAssistant[]>>('/permissions/user')
    if (!response.data.success || !response.data.data) {
      throw new Error(response.data.error || '获取用户权限失败')
    }
    return response.data.data
  },

  async updatePermissions(permissions: Record<string, Record<string, boolean>>): Promise<void> {
    const response = await api.post<ApiResponse>('/permissions/batch', { permissions })
    if (!response.data.success) {
      throw new Error(response.data.error || '更新权限配置失败')
    }
  },

  async resetDefaultPermissions(): Promise<void> {
    const response = await api.post<ApiResponse>('/permissions/reset-default')
    if (!response.data.success) {
      throw new Error(response.data.error || '重置权限失败')
    }
  },
}

export default permissionService

