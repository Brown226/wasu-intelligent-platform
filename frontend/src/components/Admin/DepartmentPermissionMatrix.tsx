/**
 * @file DepartmentPermissionMatrix.tsx
 * @description 部门权限矩阵组件，用于管理不同部门对各个AI助手的访问权限
 * 
 * @component DepartmentPermissionMatrix
 * @purpose 提供可视化的权限配置界面，允许管理员设置部门对AI助手的访问权限
 * 
 * @features
 * - 权限矩阵展示：以表格形式展示部门与AI助手的权限关系
 * - 批量权限设置：支持快速设置或取消部门对多个助手的权限
 * - 权限持久化：保存权限配置到后端数据库
 * - 实时更新：权限变更后立即生效
 * - 可视化界面：直观的开关控件展示权限状态
 * 
 * @dependencies
 * - React Hooks: useState, useEffect
 * - React Router: useNavigate用于页面导航
 * - permissionService: 提供权限相关的API调用
 * - types: Department, PrimaryAssistant类型定义
 * 
 * @usage
 * ```tsx
 * <DepartmentPermissionMatrix />
 * ```
 * 
 * @notes
 * - 该组件是管理员功能的一部分，需要管理员权限才能访问
 * - 权限变更会影响部门内所有用户的AI助手访问权限
 * - 权限配置采用布尔值表示，true表示有权限，false表示无权限
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import permissionService from '../../services/permissionService'
import { usePermission } from '../../contexts/PermissionContext'
import { Department, PrimaryAssistant } from '../../types'

interface PermissionData {
  departments: Department[]
  assistants: PrimaryAssistant[]
  permissions: Record<string, Record<string, boolean>>
}

const DepartmentPermissionMatrix: React.FC = () => {
  const navigate = useNavigate()
  const { refresh } = usePermission()
  const [data, setData] = useState<PermissionData | null>(null)
  const [permissions, setPermissions] = useState<Record<string, Record<string, boolean>>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadPermissions()
  }, [])

  const loadPermissions = async () => {
    try {
      setLoading(true)
      const result = await permissionService.getPermissions()
      setData(result)
      setPermissions(result.permissions || {})
    } catch (error) {
      console.error('加载权限配置失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const togglePermission = (deptId: number, assistantId: string) => {
    // 确保deptId作为字符串使用，因为对象键总是字符串
    const deptIdStr = deptId.toString()
    
    setPermissions(prev => {
      // 创建新的权限对象，确保不可变性
      const newPermissions = { ...prev }
      
      // 确保部门权限对象存在
      if (!newPermissions[deptIdStr]) {
        newPermissions[deptIdStr] = {}
      }
      
      // 获取当前权限状态
      const currentPermission = !!newPermissions[deptIdStr][assistantId]
      
      // 直接切换权限状态
      newPermissions[deptIdStr] = {
        ...newPermissions[deptIdStr],
        [assistantId]: !currentPermission
      }
      
      return newPermissions
    })
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      await permissionService.updatePermissions(permissions)
      alert('保存成功')
      loadPermissions()
      await refresh()
    } catch (error: any) {
      alert(error.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    if (!confirm('确定要重置为默认权限吗？')) return
    try {
      await permissionService.resetDefaultPermissions()
      alert('重置成功')
      loadPermissions()
      await refresh()
    } catch (error: any) {
      alert(error.message || '重置失败')
    }
  }

  if (loading || !data) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="flex flex-col items-center">
          <svg className="animate-spin h-10 w-10 text-primary mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-gray-500 text-sm">加载权限配置中...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 pt-6">
      {/* 头部区域 */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/admin')}
            className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors flex items-center space-x-1"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span>返回</span>
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">部门权限配置</h2>
            <p className="text-sm text-gray-500 mt-1">配置各部门可访问的一级助手权限</p>
          </div>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleReset}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors duration-200 text-sm font-medium flex items-center"
          >
            <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            重置默认
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors duration-200 text-sm font-medium flex items-center shadow-lg shadow-primary/30 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                保存中...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                保存配置
              </>
            )}
          </button>
        </div>
      </div>

      {/* 矩阵表格区域 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50/50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-50 z-10 border-r border-gray-100">
                  部门
                </th>
                {data.assistants.map((assistant) => (
                  <th
                    key={assistant.id}
                    className="px-4 py-4 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider min-w-[100px]"
                  >
                    <div className="flex flex-col items-center">
                      <span className="mb-1">{assistant.name}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {data.departments.map((dept) => (
                <tr key={dept.id} className="hover:bg-gray-50/50 transition-colors duration-150">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800 sticky left-0 bg-white hover:bg-gray-50/50 z-10 border-r border-gray-100 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.05)]">
                    <div className="flex items-center">
                      <span className="w-6 h-6 rounded bg-gray-100 text-gray-600 text-xs flex items-center justify-center mr-2 font-mono">
                        {dept.code}
                      </span>
                      {dept.name}
                    </div>
                  </td>
                  {data.assistants.map((assistant) => {
                    const isChecked = !!permissions[dept.id.toString()]?.[assistant.id]
                    return (
                      <td key={assistant.id} className="px-4 py-4 text-center">
                        <label className="inline-flex items-center cursor-pointer group p-2 rounded-lg hover:bg-white transition-all">
                          <div className="relative">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => togglePermission(dept.id, assistant.id)}
                              className="sr-only"
                            />
                            <div className={`w-6 h-6 border-2 rounded-md transition-all duration-200 flex items-center justify-center ${
                              isChecked 
                                ? 'bg-primary border-primary' 
                                : 'bg-white border-gray-300 group-hover:border-primary/50'
                            }`}>
                              {isChecked && (
                                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                          </div>
                        </label>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default DepartmentPermissionMatrix