/**
 * @file PrimaryAssistantManager.tsx
 * @description 主要AI助手管理组件，用于管理系统中的主要AI助手配置
 * 
 * @component PrimaryAssistantManager
 * @purpose 提供主要AI助手的创建、编辑、删除和配置管理功能
 * 
 * @features
 * - 助手列表展示：显示所有主要AI助手的基本信息和状态
 * - 助手创建：支持添加新的主要AI助手配置
 * - 助手编辑：支持修改现有助手的名称、描述和配置参数
 * - 助手删除：支持删除不再使用的主要AI助手
 * - 状态管理：支持启用/禁用助手功能
 * - 配置验证：确保助手配置的有效性和完整性
 * 
 * @dependencies
 * - React Hooks: useState, useEffect
 * - React Router: useNavigate用于页面导航
 * - types: PrimaryAssistant类型定义
 * - assistantService: 提供助手相关的API调用
 * - adminService: 提供管理员权限相关的API调用
 * - Common/ConfirmDialog: 确认对话框组件
 * 
 * @usage
 * ```tsx
 * <PrimaryAssistantManager />
 * ```
 * 
 * @notes
 * - 该组件是管理员功能的一部分，需要管理员权限才能访问
 * - 删除主要AI助手前需要确认，避免误操作
 * - 主要AI助手是系统核心功能，修改需要谨慎操作
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { PrimaryAssistant } from '../../types'
import assistantService from '../../services/assistantService'
import adminService from '../../services/adminService'
import ConfirmDialog from '../Common/ConfirmDialog'

const PrimaryAssistantManager: React.FC = () => {
  const navigate = useNavigate()
  const [assistants, setAssistants] = useState<PrimaryAssistant[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<PrimaryAssistant | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    display_order: 0,
  })

  useEffect(() => {
    loadAssistants()
  }, [])

  const loadAssistants = async () => {
    try {
      setLoading(true)
      const data = await assistantService.getPrimaryAssistants()
      setAssistants(data)
    } catch (error) {
      console.error('加载助手列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editing) {
        await adminService.updatePrimaryAssistant(editing.id, formData)
        alert('一级助手更新成功')
      } else {
        await adminService.createPrimaryAssistant(formData)
        alert('一级助手创建成功')
      }
      setShowForm(false)
      setEditing(null)
      setFormData({ name: '', description: '', display_order: 0 })
      loadAssistants()
    } catch (error: any) {
      console.error('操作失败:', error)
      alert(error.message || '操作失败')
    }
  }

  const handleEdit = (assistant: PrimaryAssistant) => {
    setEditing(assistant)
    setFormData({
      name: assistant.name,
      description: assistant.description || '',
      display_order: assistant.display_order,
    })
    setShowForm(true)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await adminService.deletePrimaryAssistant(deleteTarget)
      alert('一级助手删除成功')
      setDeleteTarget(null)
      loadAssistants()
    } catch (error: any) {
      console.error('删除失败:', error)
      alert(error.message || '删除失败')
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="flex flex-col items-center">
          <svg className="animate-spin h-10 w-10 text-primary mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-gray-500 text-sm">加载数据中...</span>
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
            <h2 className="text-2xl font-bold text-gray-800">一级助手管理</h2>
            <p className="text-sm text-gray-500 mt-1">配置系统的一级功能分类及其显示顺序</p>
          </div>
        </div>
        
        <button
          onClick={() => {
            setEditing(null)
            setFormData({ name: '', description: '', display_order: 0 })
            setShowForm(true)
          }}
          className="inline-flex items-center px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors duration-200 shadow-sm shadow-primary/30"
        >
          <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          新增一级助手
        </button>
      </div>

      {/* 表单区域 */}
      {showForm && (
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 animate-fade-in-down">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-800 flex items-center">
              <span className="w-1 h-6 bg-primary rounded-full mr-3"></span>
              {editing ? '编辑一级助手' : '新增一级助手'}
            </h3>
            <button 
              onClick={() => setShowForm(false)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">名称 <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                  placeholder="输入一级助手名称"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">显示顺序</label>
                <input
                  type="number"
                  value={formData.display_order}
                  onChange={(e) =>
                    setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })
                  }
                  className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                  placeholder="数字越小越靠前"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">描述</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                rows={3}
                placeholder="简要描述该一级助手的功能定位..."
              />
            </div>
            
            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditing(null)
                }}
                className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors shadow-sm shadow-primary/30 font-medium flex items-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                保存配置
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 表格区域 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50/50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-1/4">
                  名称
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-1/3">
                  描述
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-1/6">
                  顺序
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-1/4">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {assistants.length > 0 ? (
                assistants.map((assistant) => (
                  <tr key={assistant.id} className="hover:bg-gray-50/50 transition-colors duration-150 group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold mr-3">
                          {assistant.name.charAt(0)}
                        </div>
                        <div className="text-sm font-bold text-gray-900">{assistant.name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                      {assistant.description || <span className="text-gray-300 italic">无描述</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        #{assistant.display_order}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-3 opacity-100 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEdit(assistant)}
                          className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors"
                          title="编辑"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => setDeleteTarget(assistant.id)}
                          className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
                          title="删除"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center">
                      <svg className="w-16 h-16 text-gray-200 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      <h3 className="text-lg font-medium text-gray-900 mb-1">暂无一级助手</h3>
                      <p className="text-gray-500">点击右上角的“新增”按钮开始创建一个。</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title="确认删除"
          message="确定要删除这个一级助手吗？删除后关联的二级助手也将被删除。"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}

export default PrimaryAssistantManager

