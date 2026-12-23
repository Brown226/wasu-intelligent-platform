/**
 * @file api.ts
 * @description 核心API服务配置，提供HTTP请求的基础设置和拦截器
 * 
 * @purpose 配置全局API请求实例，统一处理认证、错误处理和响应格式
 * 
 * @features
 * - 基础配置：设置API基础URL和默认请求头
 * - 认证处理：自动添加JWT token到请求头
 * - 错误拦截：统一处理HTTP错误响应
 * - 401处理：自动处理token过期，清除本地存储并跳转登录页
 * - 错误标准化：使用normalizeError函数标准化错误格式
 * - 请求/响应拦截：提供请求和响应的统一处理机制
 * 
 * @interceptors
 * - 请求拦截器：自动添加Authorization头
 * - 响应拦截器：处理401错误和其他HTTP错误
 * 
 * @dependencies
 * - axios: HTTP客户端库
 * - utils/constants: API_BASE_URL, TOKEN_KEY, USER_KEY常量
 * - types: ApiResponse类型定义
 * - services/request: normalizeError函数
 * 
 * @usage
 * ```typescript
 * import api from '../services/api'
 * 
 * // GET请求
 * const response = await api.get('/users')
 * 
 * // POST请求
 * const result = await api.post('/users', userData)
 * 
 * // PUT请求
 * await api.put('/users/:id', updatedData)
 * 
 * // DELETE请求
 * await api.delete('/users/:id')
 * ```
 * 
 * @notes
 * - 所有API请求都会自动添加认证token（如果存在）
 * - 当收到401响应时，会自动清除本地存储并跳转到登录页
 * - 错误会通过normalizeError函数进行标准化处理
 * - 使用Content-Type: application/json作为默认请求头
 * - 可以通过导入api实例直接使用，也可以基于它创建特定的服务模块
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import axios from 'axios'
import { API_BASE_URL, TOKEN_KEY, USER_KEY } from '../utils/constants'
import type { ApiResponse } from '../types'
import { normalizeError } from './request'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器：添加token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器：处理错误
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token过期或无效，清除本地存储并跳转到登录页
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      window.location.href = '/login'
    }
    return Promise.reject(normalizeError(error))
  }
)

export default api
export { api }


