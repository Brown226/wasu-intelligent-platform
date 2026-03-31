import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import permissionService from '../services/permissionService'
import { Department, PrimaryAssistant } from '../types'
import { PERMISSION_CACHE_KEY, TOKEN_KEY } from '../utils/constants'
import { clearAssistantCache } from '../services/assistantCache'

interface PermissionContextValue {
  departments: Department[]
  assistants: PrimaryAssistant[]
  permissions: Record<string, Record<string, boolean>>
  accessibleAssistants: PrimaryAssistant[]
  loading: boolean
  refresh: () => Promise<void>
}

interface PermissionCache {
  timestamp: number
  data: {
    departments: Department[]
    assistants: PrimaryAssistant[]  // 这里存储的是用户可访问的助手
    permissions: Record<string, Record<string, boolean>>
  }
}

const PermissionContext = createContext<PermissionContextValue | undefined>(undefined)

const cacheTTL = 5 * 60 * 1000

export const PermissionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [departments, setDepartments] = useState<Department[]>([])
  const [assistants, setAssistants] = useState<PrimaryAssistant[]>([])
  const [permissions, setPermissions] = useState<Record<string, Record<string, boolean>>>({})
  const [loading, setLoading] = useState(true)

  const loadFromCache = (): PermissionCache | null => {
    const raw = localStorage.getItem(PERMISSION_CACHE_KEY)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw) as PermissionCache
      if (Date.now() - parsed.timestamp > cacheTTL) {
        localStorage.removeItem(PERMISSION_CACHE_KEY)
        return null
      }
      return parsed
    } catch {
      return null
    }
  }

  const saveCache = (data: PermissionCache['data']) => {
    const payload: PermissionCache = {
      timestamp: Date.now(),
      data
    }
    localStorage.setItem(PERMISSION_CACHE_KEY, JSON.stringify(payload))
  }

  const fetchPermissions = async () => {
    setLoading(true)
    try {
      console.log('开始获取权限数据...')
      // 获取当前用户可访问的助手
      const userPermissionsResponse = await permissionService.getUserPermissions()
      console.log('用户权限响应:', userPermissionsResponse)
      const accessibleAssistants = userPermissionsResponse || []
      
      // 获取所有部门和助手信息（用于管理界面）
      const allData = await permissionService.getPermissions()
      console.log('所有权限数据:', allData)
      
      setDepartments(allData.departments || [])
      // 重要：这里设置的是用户可访问的助手，不是所有助手
      setAssistants(accessibleAssistants)
      setPermissions(allData.permissions || {})
      
      // 保存用户可访问的助手到缓存
      saveCache({
        departments: allData.departments || [],
        assistants: accessibleAssistants,
        permissions: allData.permissions || {}
      })
    } catch (error) {
      console.error('加载权限失败', error)
    } finally {
      setLoading(false)
    }
  }

  const refresh = useCallback(async () => {
    localStorage.removeItem(PERMISSION_CACHE_KEY)
    clearAssistantCache()
    await fetchPermissions()
    // 通知数据已更新
    window.dispatchEvent(new CustomEvent('permission:refreshed'))
  }, [])  // 空依赖数组，因为 fetchPermissions 函数内部不依赖外部状态

  useEffect(() => {
    const handleLoginSuccess = async () => {
      localStorage.removeItem(PERMISSION_CACHE_KEY)
      clearAssistantCache()
      await fetchPermissions()
    }
    window.addEventListener('auth:login_success', handleLoginSuccess)
    return () => window.removeEventListener('auth:login_success', handleLoginSuccess)
  }, [])

  useEffect(() => {
    // 检查用户是否已登录
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) {
      // 用户未登录，不获取权限数据
      setLoading(false)
      return
    }

    const cached = loadFromCache()
    if (cached) {
      setDepartments(cached.data.departments || [])
      // 从缓存加载的 assistants 已经是过滤后的用户可访问助手
      setAssistants(cached.data.assistants || [])
      setPermissions(cached.data.permissions || {})
      setLoading(false)
    } else {
      fetchPermissions()
    }
  }, [])

  // 直接返回 assistants，因为现在 assistants 已经是过滤后的用户可访问助手列表
  const accessibleAssistants = assistants

  const value = useMemo<PermissionContextValue>(
    () => ({
      departments,
      assistants,
      permissions,
      accessibleAssistants,
      loading,
      refresh
    }),
    [departments, assistants, permissions, loading, refresh]  // 移除 accessibleAssistants 依赖
  )

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>
}

export const usePermission = () => {
  const ctx = useContext(PermissionContext)
  if (!ctx) {
    throw new Error('usePermission must be used within PermissionProvider')
  }
  return ctx
}
