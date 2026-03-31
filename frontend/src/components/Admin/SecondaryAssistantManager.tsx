/**
 * @file SecondaryAssistantManager.tsx
 * @description 次要AI助手管理组件，用于管理系统中的次要AI助手配置
 * 
 * @component SecondaryAssistantManager
 * @purpose 提供次要AI助手的创建、编辑、删除和配置管理功能
 * 
 * @features
 * - 助手列表展示：显示所有次要AI助手的基本信息和状态
 * - 助手创建：支持添加新的次要AI助手配置
 * - 助手编辑：支持修改现有助手的名称、描述和配置参数
 * - 助手删除：支持删除不再使用的次要AI助手
 * - 关联管理：管理次要助手与主要助手的关联关系
 * - 状态管理：支持启用/禁用助手功能
 * 
 * @dependencies
 * - React Hooks: useState, useEffect
 * - React Router: useNavigate用于页面导航
 * - types: SecondaryAssistant, PrimaryAssistant类型定义
 * - assistantService: 提供助手相关的API调用
 * - adminService: 提供管理员权限相关的API调用
 * - Common/ConfirmDialog: 确认对话框组件
 * 
 * @usage
 * ```tsx
 * <SecondaryAssistantManager />
 * ```
 * 
 * @notes
 * - 该组件是管理员功能的一部分，需要管理员权限才能访问
 * - 次要AI助手必须关联一个主要AI助手
 * - 删除次要AI助手前需要确认，避免误操作
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { SecondaryAssistant, PrimaryAssistant } from '../../types'
import assistantService from '../../services/assistantService'
import adminService from '../../services/adminService'
import ConfirmDialog from '../Common/ConfirmDialog'
import TestConnectionButton from './TestConnectionButton'

const createEmptyFormData = () => ({
  primary_assistant_id: '',
  name: '',
  description: '',
  url: '',
  display_order: 0,
  mode: 'embed',
  platform: '',
  api_url: '',
  api_key: '',
  user_identifier: '',
  conversation_id: '',
})

const SecondaryAssistantManager: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [assistants, setAssistants] = useState<SecondaryAssistant[]>([])
  const [primaryAssistants, setPrimaryAssistants] = useState<PrimaryAssistant[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<SecondaryAssistant | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [formData, setFormData] = useState(createEmptyFormData())
  const [showApiKey, setShowApiKey] = useState(false)
  
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      // 清除缓存并强制刷新数据
      assistantService.clearCache()
      const [secondary, primary, adminList] = await Promise.all([
        assistantService.getSecondaryAssistants(undefined, true), // 强制刷新缓存
        assistantService.getPrimaryAssistants(),
        adminService.listSecondaryAssistants(),
      ])
      setPrimaryAssistants(primary)
      const map: Record<string, any> = {}
    adminList.data.assistants.forEach((a: any) => { map[a.id] = a })
    setAssistants(secondary.map(a => ({
      ...a,
      platform: map[a.id]?.platform,
      api_url: map[a.id]?.api_url,
      user_identifier: map[a.id]?.user_identifier,
      last_sync_time: map[a.id]?.last_sync_time,
      sync_status: map[a.id]?.sync_status,
      sync_error: map[a.id]?.sync_error, // 确保同步错误信息也存入
      has_api_key: map[a.id]?.has_api_key,
      api_key_mask: map[a.id]?.api_key_mask,
      conversation_id: map[a.id]?.conversation_id,
      mode: map[a.id]?.mode || 'embed',
      description: map[a.id]?.description || a.description // 确保描述信息正确合并
    }) as any))
    } catch (error) {
      console.error('加载数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const submitData = {
        ...formData,
        user_identifier: user?.id || ''
      }
      if (editing) {
        await adminService.updateSecondaryAssistant(editing.id, submitData)
      } else {
        await adminService.createSecondaryAssistant(submitData)
      }
      setShowForm(false)
      setEditing(null)
      resetFormData()
      loadData()
      // 通知数据已更新，首页会刷新
      window.dispatchEvent(new CustomEvent('permission:refreshed'))
    } catch (error: any) {
      alert(error.message || '操作失败')
    }
  }

  const resetFormData = () => {
    setFormData(createEmptyFormData())
    setShowApiKey(false)
  }

  const handleEdit = async (assistant: SecondaryAssistant) => {
    setEditing(assistant)
    try {
      const fullData = await adminService.getSecondaryAssistantById(assistant.id)
      setFormData({
        primary_assistant_id: fullData.primary_assistant_id,
        name: fullData.name,
        description: fullData.description || '',
        url: fullData.url,
        display_order: fullData.display_order,
        mode: fullData.mode || 'embed',
        platform: fullData.platform || '',
        api_url: fullData.api_url || '',
        api_key: fullData.api_key || '',
        user_identifier: fullData.user_identifier || '',
        conversation_id: fullData.conversation_id || '',
      })
    } catch (error) {
      console.error('获取助手详情失败:', error)
      const ext = assistant as any
      setFormData({
        primary_assistant_id: assistant.primary_assistant_id,
        name: assistant.name,
        description: assistant.description || '',
        url: assistant.url,
        display_order: assistant.display_order,
        mode: ext.mode || 'embed',
        platform: ext.platform || '',
        api_url: ext.api_url || '',
        api_key: '',
        user_identifier: ext.user_identifier || '',
        conversation_id: ext.conversation_id || '',
      })
    }
    setShowForm(true)
    setShowApiKey(false)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await adminService.deleteSecondaryAssistant(deleteTarget)
      setDeleteTarget(null)
      loadData()
      // 通知数据已更新，首页会刷新
      window.dispatchEvent(new CustomEvent('permission:refreshed'))
    } catch (error: any) {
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
            <h2 className="text-2xl font-bold text-gray-800">二级助手管理</h2>
            <p className="text-sm text-gray-500 mt-1">管理具体的功能入口及其链接地址</p>
          </div>
        </div>
        
        <button
          onClick={() => {
            setEditing(null)
            setFormData(createEmptyFormData())
            setShowApiKey(false)
            setShowForm(true)
          }}
          className="inline-flex items-center px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors duration-200 shadow-sm shadow-primary/30"
        >
          <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          新增二级助手
        </button>
      </div>

      {/* 表单区域 */}
      {showForm && (
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 animate-fade-in-down">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-800 flex items-center">
              <span className="w-1 h-6 bg-primary rounded-full mr-3"></span>
              {editing ? '编辑二级助手' : '新增二级助手'}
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
              {/* 基础信息 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">所属一级助手 <span className="text-red-500">*</span></label>
                <div className="relative">
                  <select
                    value={formData.primary_assistant_id}
                    onChange={(e) =>
                      setFormData({ ...formData, primary_assistant_id: e.target.value })
                    }
                    className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200 appearance-none"
                    required
                  >
                    <option value="">请选择所属分类</option>
                    {primaryAssistants.map((pa) => (
                      <option key={pa.id} value={pa.id}>
                        {pa.name}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">助手名称 <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                  placeholder="输入二级助手名称"
                  required
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">功能描述</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200 resize-none"
                rows={3}
                placeholder="请输入助手的功能描述，例如：提供文档智能检索、知识问答等功能"
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">链接地址 <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                    </svg>
                  </div>
                  <input
                    type="url"
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    className="block w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                    placeholder="https://..."
                    required
                  />
                </div>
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

            {/* 模式选择 */}
            <div className="border-t border-gray-100 pt-6">
              <h4 className="text-base font-medium text-gray-800 mb-4">功能配置</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">展示模式 <span className="text-red-500">*</span></label>
                  <select
                    value={formData.mode}
                    onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                    className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                    required
                  >
                    <option value="embed">嵌入模式 (iframe)</option>
                    <option value="chat">统一UI窗口模式</option>
                  </select>
                </div>
              </div>

              {/* API 配置区域 - 仅在 chat 模式下显示 */}
              {formData.mode === 'chat' && (
                <div className="bg-gray-50 rounded-xl p-6 space-y-6 border border-gray-100">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">平台 <span className="text-red-500">*</span></label>
                      <select
                        value={formData.platform}
                        onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                        className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                        required={formData.mode === 'chat'}
                      >
                        <option value="">请选择平台</option>
                        <option value="ragflow">RagFlow</option>
                        <option value="maxkb">MaxKB</option>
                        <option value="sqlbot">SQLBot</option>
                        <option value="dify">Dify</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">API 地址 <span className="text-red-500">*</span></label>
                      <input
                        type="url"
                        value={formData.api_url}
                        onChange={(e) => setFormData({ ...formData, api_url: e.target.value })}
                        className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                        placeholder="例如: https://api.example.com/v1"
                        required={formData.mode === 'chat'}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">API 密钥 <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <input
                          type={showApiKey ? "text" : "password"}
                          value={formData.api_key}
                          onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                          className="block w-full px-4 py-3 pr-12 border border-gray-200 rounded-xl bg-white focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                          placeholder="请输入 API Key"
                          required={formData.mode === 'chat'}
                        />
                        <button
                          type="button"
                          onClick={() => setShowApiKey(!showApiKey)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                        >
                          {showApiKey ? (
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                          ) : (
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-center px-4 py-3 bg-blue-50 border border-blue-100 rounded-xl">
                      <div className="text-center">
                        <div className="text-sm font-medium text-blue-800 mb-1">用户标识</div>
                        <div className="text-xs text-blue-600">自动使用当前登录账户号</div>
                        <div className="text-xs text-gray-500 mt-1">账户: {user?.username || '未知'}</div>
                      </div>
                    </div>
                  </div>

                  {formData.platform === 'ragflow' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">会话ID <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={formData.conversation_id}
                        onChange={(e) => setFormData({ ...formData, conversation_id: e.target.value })}
                        className="block w-full px-4 py-3 border border-gray-200 rounded-xl bg-white focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                        placeholder="请输入 RagFlow 的 chat_id"
                        required={formData.platform === 'ragflow'}
                      />
                    </div>
                  )}
                </div>
              )}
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
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  名称
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  所属分类
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  链接
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  平台
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  连接状态
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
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
                        <div className="h-8 w-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-xs mr-3">
                          {assistant.display_order}
                        </div>
                        <div className="text-sm font-medium text-gray-900">{assistant.name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {assistant.primary_assistant_name ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                          {assistant.primary_assistant_name}
                        </span>
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate group-hover:text-gray-700">
                      <a 
                        href={assistant.url} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="hover:text-primary hover:underline flex items-center"
                      >
                        <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                        {assistant.url}
                      </a>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{(assistant as any).platform || '-'}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex flex-col">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
                          (assistant as any).sync_status === 'success' 
                            ? 'bg-green-50 text-green-700 border-green-200' 
                            : (assistant as any).sync_status === 'failed' 
                              ? 'bg-red-50 text-red-700 border-red-200' 
                              : 'bg-gray-50 text-gray-600 border-gray-200'
                        }`}>
                          {(assistant as any).sync_status === 'success' ? '已连接' : (assistant as any).sync_status === 'failed' ? '未连接' : '未检测'}
                        </span>
                        {((assistant as any).sync_status === 'failed' && (assistant as any).sync_error) && (
                          <span className="text-xs text-red-500 mt-1 truncate max-w-[240px]" title={(assistant as any).sync_error}>{(assistant as any).sync_error}</span>
                        )}
                      </div>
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
                        
                        {(assistant as any).mode === 'chat' && (
                          <TestConnectionButton 
                            assistantId={assistant.id} 
                            onStatusChange={async () => {
                              // 刷新状态
                              const s = await adminService.getSecondaryAssistantSyncStatus(assistant.id)
                              setAssistants(prev => prev.map(x => x.id === assistant.id ? ({ ...x, sync_status: (s.data as any).sync_status, last_sync_time: (s.data as any).last_sync_time, sync_error: (s.data as any).sync_error } as any) : x))
                            }} 
                          />
                        )}

                        {((assistant as any).has_api_key) ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-green-50 text-green-700 border border-green-200">已配置密钥</span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-50 text-gray-600 border border-gray-200">未配置密钥</span>
                        )}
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
                      <h3 className="text-lg font-medium text-gray-900 mb-1">暂无二级助手</h3>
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
          message="确定要删除这个二级助手吗？"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  )
}

export default SecondaryAssistantManager

