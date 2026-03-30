/**
 * @file UserManagement.tsx
 * @description 用户管理组件，用于管理系统中的用户账户和权限
 * 
 * @component UserManagement
 * @purpose 提供用户账户的管理功能，包括用户列表展示、删除和密码重置
 * 
 * @features
 * - 用户列表展示：显示所有用户的基本信息和状态
 * - 用户删除：支持单个和批量删除用户账户
 * - 密码重置：支持重置用户密码
 * - 批量操作：支持批量选择和删除用户
 * 
 * @dependencies
 * - React Hooks: useState, useEffect
 * - types: User类型定义
 * - adminService: 提供用户管理相关的API调用
 * - UserTable: 用户表格组件
 * 
 * @usage
 * ```tsx
 * <UserManagement />
 * ```
 * 
 * @notes
 * - 该组件是管理员功能的一部分，需要管理员权限才能访问
 * - 删除用户账户前需要确认，避免误操作
 * 
 * @author 系统开发团队
 * @version 2.0.0
 * @date 2025-12-16
 */

import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { User } from '../../types'
import adminService from '../../services/adminService'
import UserTable from './UserTable'

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const data = await adminService.getUsers()
      setUsers(data)
    } catch (error) {
      console.error('获取用户列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const handleRefresh = () => {
    fetchUsers()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/admin')}
            className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors flex items-center space-x-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span>返回</span>
          </button>
          <h2 className="text-2xl font-bold text-gray-800">用户管理</h2>
        </div>
        <button
          onClick={handleRefresh}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>刷新</span>
        </button>
      </div>

      <UserTable users={users} onRefresh={handleRefresh} />
    </div>
  )
}

export default UserManagement