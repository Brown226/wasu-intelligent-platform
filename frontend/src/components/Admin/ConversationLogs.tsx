/**
 * @file ConversationLogs.tsx
 * @description 对话日志管理组件，用于查看、筛选和管理系统中的所有对话记录
 * 
 * @component ConversationLogs
 * @purpose 提供对话日志的查看、搜索、筛选和批量清理功能
 * 
 * @features
 * - 多维度筛选：按部门、用户、二级助手、平台和日期范围筛选对话记录
 * - 排序功能：支持按部门、二级助手和创建时间排序
 * - 内容预览：点击可查看完整的提问和回答内容
 * - 批量清理：支持按日期范围批量删除对话日志
 * - 分页浏览：支持大量数据的分页展示
 * 
 * @dependencies
 * - React Hooks: useState, useEffect, useRef
 * - React Router: useNavigate用于页面导航
 * - adminService: 提供对话日志相关的API调用
 * 
 * @usage
 * ```tsx
 * <ConversationLogs />
 * ```
 * 
 * @notes
 * - 该组件是管理员功能的一部分，需要管理员权限才能访问
 * - 批量清理操作会自动保留最近30天内的数据
 * - 支持模糊搜索和精确搜索用户名
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import adminService, { ConversationLog } from '../../services/adminService'

const ConversationLogs: React.FC = () => {
  const navigate = useNavigate()
  const [logs, setLogs] = useState<ConversationLog[]>([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  })
  
  // Filters
  const [platform, setPlatform] = useState('')
  const [assistantId, setAssistantId] = useState('')
  const [assistants, setAssistants] = useState<any[]>([])
  
  // New Filters
  const [departments, setDepartments] = useState<{id: number, name: string}[]>([])
  const [selectedDepartmentIds, setSelectedDepartmentIds] = useState<number[]>([])
  const [isDepartmentDropdownOpen, setIsDepartmentDropdownOpen] = useState(false)
  const departmentDropdownRef = useRef<HTMLDivElement>(null)

  const [usernameQuery, setUsernameQuery] = useState('')
  const [userSuggestions, setUserSuggestions] = useState<{id: string, username: string, display_name: string}[]>([])
  const [showUserSuggestions, setShowUserSuggestions] = useState(false)
  
  const [sortBy, setSortBy] = useState<string>('created_at')
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC')

  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [showCleanupConfirm, setShowCleanupConfirm] = useState(false)
  const [cleanupRange, setCleanupRange] = useState({ start: '', end: '' })
  
  // Expanded content state
  const [expandedContent, setExpandedContent] = useState<{ title: string; content: string } | null>(null)

  const fetchLogs = async (page = 1) => {
    try {
      setLoading(true)
      const data = await adminService.getConversationLogs({
        page,
        limit: pagination.limit,
        platform: platform || undefined,
        username: usernameQuery || undefined,
        secondary_assistant_id: assistantId || undefined,
        department_ids: selectedDepartmentIds.length > 0 ? selectedDepartmentIds : undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        sort_by: sortBy,
        sort_order: sortOrder
      })
      setLogs(data.data.logs)
      setPagination(data.data.pagination)
    } catch (error) {
      console.error('Failed to fetch logs', error)
    } finally {
      setLoading(false)
    }
  }

  // Load initial data
  useEffect(() => {
    (async () => {
      try {
        const [assistantsRes, departmentsRes] = await Promise.all([
          adminService.listSecondaryAssistants(),
          adminService.getDepartments()
        ])
        setAssistants(assistantsRes.data.assistants)
        setDepartments(departmentsRes)
      } catch (e) {
        console.error('Failed to load metadata', e)
      }
      fetchLogs(1)
    })()
  }, [])

  // Debounced User Search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (usernameQuery) {
        // Here we could call an API to get user suggestions
        // For now we just use the main search which supports partial matching
        setShowUserSuggestions(true)
        fetchLogs(1) 
      } else {
        setShowUserSuggestions(false)
        fetchLogs(1)
      }
    }, 500) // 500ms debounce
    return () => clearTimeout(timer)
  }, [usernameQuery, pagination.limit, platform, assistantId, startDate, endDate, selectedDepartmentIds, sortBy, sortOrder])

  // Click outside listener for department dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (departmentDropdownRef.current && !departmentDropdownRef.current.contains(event.target as Node)) {
        setIsDepartmentDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Trigger fetch when departments, sort, or pagination changes
  useEffect(() => {
    fetchLogs(1)
  }, [selectedDepartmentIds, sortBy, sortOrder, platform, assistantId, startDate, endDate])

  const handleSearch = () => {
    fetchLogs(1)
  }

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC')
    } else {
      setSortBy(field)
      setSortOrder('ASC') // Default to ASC for new column
    }
  }

  const toggleDepartment = (id: number) => {
    setSelectedDepartmentIds(prev => 
      prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
    )
  }

  const selectAllDepartments = () => {
    if (selectedDepartmentIds.length === departments.length) {
      setSelectedDepartmentIds([])
    } else {
      setSelectedDepartmentIds(departments.map(d => d.id))
    }
  }

  const handleCleanupClick = () => {
    if (!startDate || !endDate) {
      alert('请先选择要清理的起止日期范围')
      return
    }
    setCleanupRange({ start: startDate, end: endDate })
    setShowCleanupConfirm(true)
  }

  const handleConfirmCleanup = async () => {
    try {
      await adminService.deleteConversationLogs({
        start_date: cleanupRange.start,
        end_date: cleanupRange.end
      })
      alert('清理成功')
      setShowCleanupConfirm(false)
      fetchLogs(1)
    } catch (error: any) {
      alert(error.response?.data?.error || error.message || '清理失败')
    }
  }

  return (
    <div className="space-y-6 pt-6">
       {/* Header & Filters */}
       <div className="flex flex-col gap-4">
         <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate('/admin')}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                title="返回管理主页"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              <h2 className="text-2xl font-bold text-gray-800">对话日志管理</h2>
            </div>
            <div className="text-sm text-gray-500">
               当前共有记录: <span className="font-bold text-gray-700">{pagination.total}</span> 条
            </div>
         </div>
         
        <div className="flex flex-wrap gap-2 items-center bg-gray-50 p-4 rounded-lg border border-gray-200 z-20 relative">
          
          {/* Department Filter */}
          <div className="relative" ref={departmentDropdownRef}>
            <button 
              onClick={() => setIsDepartmentDropdownOpen(!isDepartmentDropdownOpen)}
              className="border rounded px-3 py-1.5 text-sm bg-white min-w-[120px] text-left flex justify-between items-center"
            >
              <span className="truncate">
                {selectedDepartmentIds.length === 0 
                  ? '请选择部门' 
                  : selectedDepartmentIds.length === departments.length 
                    ? '所有部门' 
                    : `已选 ${selectedDepartmentIds.length} 个部门`}
              </span>
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {isDepartmentDropdownOpen && (
              <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-2 max-h-60 overflow-y-auto">
                <label className="flex items-center px-2 py-1.5 hover:bg-gray-50 rounded cursor-pointer border-b mb-1 pb-2">
                  <input 
                    type="checkbox" 
                    checked={selectedDepartmentIds.length === departments.length && departments.length > 0}
                    onChange={selectAllDepartments}
                    className="mr-2 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-bold text-gray-700">全选</span>
                </label>
                {departments.map(dept => (
                  <label key={dept.id} className="flex items-center px-2 py-1.5 hover:bg-gray-50 rounded cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={selectedDepartmentIds.includes(dept.id)}
                      onChange={() => toggleDepartment(dept.id)}
                      className="mr-2 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-600">{dept.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* User Search */}
          <div className="relative">
            <input 
              type="text" 
              placeholder="用户搜索 (模糊/精确)" 
              value={usernameQuery}
              onChange={(e) => setUsernameQuery(e.target.value)}
              className="border rounded px-3 py-1.5 text-sm w-40"
            />
            {/* Simple autocomplete hint logic could go here, for now relying on instant filter feedback */}
          </div>

          <select 
            value={assistantId} 
            onChange={(e) => setAssistantId(e.target.value)}
            className="border rounded px-3 py-1.5 text-sm max-w-xs"
          >
            <option value="">所有二级助手</option>
            {assistants.map(a => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          <select 
            value={platform} 
            onChange={(e) => setPlatform(e.target.value)}
            className="border rounded px-3 py-1.5 text-sm w-32"
          >
            <option value="">所有平台</option>
            <option value="dify">Dify</option>
            <option value="ragflow">RagFlow</option>
            <option value="maxkb">MaxKB</option>
            <option value="sqlbot">SQLBot</option>
          </select>
          
          <div className="flex items-center gap-1 border-l pl-2 ml-2 border-gray-300">
             <span className="text-sm text-gray-500">日期范围:</span>
             <input 
               type="date" 
               value={startDate}
               onChange={(e) => setStartDate(e.target.value)}
               className="border rounded px-2 py-1.5 text-sm"
             />
             <span className="text-gray-400">-</span>
             <input 
               type="date" 
               value={endDate}
               onChange={(e) => setEndDate(e.target.value)}
               className="border rounded px-2 py-1.5 text-sm"
             />
          </div>

           <button 
             onClick={handleSearch} 
             className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700 transition-colors ml-auto"
           >
             筛选
           </button>
           
           <button 
             onClick={handleCleanupClick} 
             className="bg-red-50 text-red-600 border border-red-200 px-4 py-1.5 rounded text-sm hover:bg-red-100 transition-colors flex items-center gap-1"
             title="批量删除所选日期范围内的日志"
           >
             <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
             </svg>
             批量清理
           </button>
         </div>
       </div>

       {/* Table */}
       <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
         <table className="min-w-full divide-y divide-gray-200 table-fixed">
           <thead className="bg-gray-50">
             <tr>
               <th 
                 className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32 cursor-pointer hover:bg-gray-100"
                 onClick={() => handleSort('department')}
               >
                 部门 {sortBy === 'department' && (sortOrder === 'ASC' ? '↑' : '↓')}
               </th>
               <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">用户</th>
               <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">平台</th>
               <th 
                 className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40 cursor-pointer hover:bg-gray-100"
                 onClick={() => handleSort('secondary_assistant')}
               >
                 所属二级助手 {sortBy === 'secondary_assistant' && (sortOrder === 'ASC' ? '↑' : '↓')}
               </th>
               <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">提问</th>
               <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">回答</th>
               <th 
                 className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40 cursor-pointer hover:bg-gray-100"
                 onClick={() => handleSort('created_at')}
               >
                 时间 {sortBy === 'created_at' && (sortOrder === 'ASC' ? '↑' : '↓')}
               </th>
             </tr>
           </thead>
           <tbody className="bg-white divide-y divide-gray-200">
             {loading ? (
               <tr>
                 <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                   加载中...
                 </td>
               </tr>
             ) : logs.length === 0 ? (
               <tr>
                 <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                   暂无日志记录
                 </td>
               </tr>
             ) : (
               logs.map(log => (
                 <tr key={log.id} className="hover:bg-gray-50">
                   <td className="px-6 py-4 text-sm text-gray-500 truncate" title={log.department_name || '无部门'}>
                     {log.department_name || '-'}
                   </td>
                   <td className="px-6 py-4 text-sm text-gray-900 font-medium truncate" title={log.display_name || log.username}>
                     {log.display_name || log.username}
                   </td>
                   <td className="px-6 py-4 text-sm text-gray-500">
                     <span className={`px-2 py-1 rounded-full text-xs ${
                       log.platform === 'dify' ? 'bg-blue-100 text-blue-800' :
                       log.platform === 'ragflow' ? 'bg-green-100 text-green-800' :
                       'bg-gray-100 text-gray-800'
                     }`}>
                       {log.platform}
                     </span>
                   </td>
                   <td className="px-6 py-4 text-sm text-gray-500 truncate" title={log.secondary_assistant_name}>
                     {log.secondary_assistant_name || '-'}
                   </td>
                   <td 
                     className="px-6 py-4 text-sm text-gray-500 truncate cursor-pointer hover:text-blue-600 hover:bg-blue-50 transition-colors max-w-xs" 
                     title="点击查看完整内容"
                     onClick={() => setExpandedContent({ title: '提问内容', content: log.message_content })}
                   >
                     {log.message_content}
                   </td>
                   <td 
                     className="px-6 py-4 text-sm text-gray-500 truncate cursor-pointer hover:text-blue-600 hover:bg-blue-50 transition-colors max-w-xs" 
                     title="点击查看完整内容"
                     onClick={() => setExpandedContent({ title: '回答内容', content: log.response_content })}
                   >
                     {log.response_content}
                   </td>
                   <td className="px-6 py-4 text-sm text-gray-500">{new Date(log.created_at).toLocaleString()}</td>
                 </tr>
               ))
             )}
           </tbody>
         </table>
       </div>
       
       {/* Pagination */}
       <div className="flex justify-between items-center bg-white px-4 py-3 border border-gray-200 rounded-lg shadow-sm">
         <div className="text-sm text-gray-700">
           共 <span className="font-medium">{pagination.total}</span> 条记录，
           第 <span className="font-medium">{pagination.page}</span> / <span className="font-medium">{pagination.pages}</span> 页
         </div>
         <div className="flex space-x-2">
           <button
             onClick={() => fetchLogs(pagination.page - 1)}
             disabled={pagination.page === 1}
             className="px-3 py-1 border rounded text-sm disabled:opacity-50 hover:bg-gray-50"
           >
             上一页
           </button>
           <button
             onClick={() => fetchLogs(pagination.page + 1)}
             disabled={pagination.page === pagination.pages || pagination.pages === 0}
             className="px-3 py-1 border rounded text-sm disabled:opacity-50 hover:bg-gray-50"
           >
             下一页
           </button>
         </div>
       </div>

       {/* Cleanup Confirmation Modal */}
       {showCleanupConfirm && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
           <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
             <h3 className="text-lg font-bold text-gray-900 mb-4">确认批量清理</h3>
             <p className="text-gray-600 mb-4">
               您确定要删除 <span className="font-bold text-red-600">{cleanupRange.start}</span> 至 <span className="font-bold text-red-600">{cleanupRange.end}</span> 期间的所有对话日志吗？
             </p>
             <p className="text-sm text-red-500 bg-red-50 p-3 rounded mb-6 border border-red-100">
               警告：此操作不可恢复！系统将自动保留最近30天内的数据。
             </p>
             <div className="flex justify-end gap-3">
               <button
                 onClick={() => setShowCleanupConfirm(false)}
                 className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
               >
                 取消
               </button>
               <button
                 onClick={handleConfirmCleanup}
                 className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
               >
                 确认删除
               </button>
             </div>
           </div>
         </div>
       )}

       {/* Content Expansion Modal */}
       {expandedContent && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setExpandedContent(null)}>
           <div className="bg-white rounded-lg p-6 max-w-2xl w-full shadow-xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
             <div className="flex justify-between items-center mb-4 border-b pb-2">
               <h3 className="text-lg font-bold text-gray-900">{expandedContent.title}</h3>
               <button onClick={() => setExpandedContent(null)} className="text-gray-400 hover:text-gray-600">
                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                 </svg>
               </button>
             </div>
             <div className="overflow-y-auto flex-1 p-4 bg-gray-50 rounded border border-gray-100 text-gray-800 whitespace-pre-wrap leading-relaxed">
               {expandedContent.content}
             </div>
             <div className="mt-4 flex justify-end">
               <button
                 onClick={() => setExpandedContent(null)}
                 className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-dark"
               >
                 关闭
               </button>
             </div>
           </div>
         </div>
       )}
    </div>
  )
}

export default ConversationLogs
