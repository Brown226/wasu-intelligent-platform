import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import { ApiResponse } from '../types'
import { TOKEN_KEY, USER_KEY } from '../utils/constants'

export interface AuthUser {
  id: string
  username: string
  displayName?: string
  department?: string
  role?: string
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  register: (
    username: string,
    displayName: string,
    departmentId: number,
    password: string,
    confirmPassword: string
  ) => Promise<void>
  logout: () => void
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const stored = localStorage.getItem(USER_KEY)
    if (!stored) return null
    try {
      return JSON.parse(stored)
    } catch {
      return null
    }
  })
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [loading, setLoading] = useState(false)

  const persistSession = (nextUser: AuthUser | null, nextToken: string | null) => {
    setUser(nextUser)
    setToken(nextToken)
    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
    if (nextUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
    } else {
      localStorage.removeItem(USER_KEY)
    }
  }

  const login = async (username: string, password: string) => {
    setLoading(true)
    try {
      const res = await api.post<ApiResponse<{ token: string; user: AuthUser }>>('/auth/login', {
        username,
        password
      })
      if (!res.data.success) throw new Error(res.data.error || '登录失败')
      persistSession(res.data.data.user, res.data.data.token)
    } catch (err: any) {
      if (err.message) {
        throw new Error(err.message)
      }
      throw new Error('登录失败，请检查账号和密码')
    } finally {
      setLoading(false)
    }
  }

  const register = async (
    username: string,
    displayName: string,
    departmentId: number,
    password: string,
    confirmPassword: string
  ) => {
    setLoading(true)
    try {
      const res = await api.post<ApiResponse<{ token: string; user: AuthUser }>>('/auth/register', {
        username,
        displayName,
        departmentId,
        password,
        confirmPassword
      })
      if (!res.data.success) throw new Error(res.data.error || '注册失败')
      persistSession(res.data.data.user, res.data.data.token)
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    persistSession(null, null)
    window.dispatchEvent(new CustomEvent('auth:logout'))
  }

  const refreshProfile = async () => {
    if (!token) return
    try {
      const res = await api.get<ApiResponse<AuthUser>>('/auth/me')
      if (res.data.success && res.data.data) {
        persistSession(res.data.data, token)
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (token && !user) {
      refreshProfile()
    }
  }, [token])

  useEffect(() => {
    const handleLoginSuccess = () => {
      window.dispatchEvent(new CustomEvent('auth:login_success'))
    }
    window.addEventListener('auth:login_success', handleLoginSuccess)
    return () => window.removeEventListener('auth:login_success', handleLoginSuccess)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      logout,
      refreshProfile
    }),
    [user, token, loading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
