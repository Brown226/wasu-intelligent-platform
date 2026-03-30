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
import { normalizeError, filterGoMemoryAddresses } from './request'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // 配置数组参数序列化
  paramsSerializer: (params) => {
    return Object.entries(params)
      .filter(([_, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => {
        if (Array.isArray(value)) {
          return value.map(val => `${encodeURIComponent(key)}=${encodeURIComponent(val)}`).join('&')
        }
        return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
      })
      .join('&')
  }
})

// 请求拦截器：添加token
  api.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem(TOKEN_KEY)
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      // 添加更详细的调试信息
      console.log('API Request:', {
        url: config.baseURL + config.url,
        method: config.method,
        headers: config.headers,
        data: config.data,
        params: config.params,
        token: token ? 'exists' : 'missing'
      })
      return config
    },
    (error) => {
      console.error('API Request Error:', error)
      return Promise.reject(error)
    }
  )

// 响应拦截器：处理错误
api.interceptors.response.use(
  (response) => {
    // 过滤响应数据中的Go内存地址（跳过Blob和ArrayBuffer等二进制数据）
    if (response.data && typeof response.data === 'object' && response.data instanceof Blob === false) {
      response.data = filterGoMemoryAddresses(response.data)
    }
    
    // 过滤日志输出中的Go内存地址
    const logUrl = response.config.baseURL + response.config.url
    const logData = response.data instanceof Blob ? '[Blob data]' : filterGoMemoryAddresses(response.data)
    
    console.log('API Response:', {
      url: logUrl,
      status: response.status,
      data: logData
    })
    return response
  },
  (error) => {
    // 过滤错误信息和日志中的Go内存地址
    const logUrl = error.config?.baseURL + error.config?.url
    const errorData = error.response?.data
    const logData = errorData instanceof Blob ? '[Blob error data]' : (errorData ? filterGoMemoryAddresses(errorData) : undefined)
    const logMessage = filterGoMemoryAddresses(error.message)
    
    console.error('API Response Error:', {
      url: logUrl,
      status: error.response?.status,
      data: logData,
      message: logMessage
    })
    if (error.response?.status === 401) {
      if (!error.config?.url?.includes('/auth/login')) {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(USER_KEY)
        window.location.href = '/login'
      }
    }
    return Promise.reject(normalizeError(error))
  }
)

export default api
export { api }

/**
 * 将Markdown内容转换为其他格式
 * @param markdownContent Markdown内容
 * @param outputFormat 输出格式 (docx, pptx, xlsx)
 * @returns 转换后的文件Blob对象和文件名
 */
export const reverseConvert = async (markdownContent: string, outputFormat: string) => {
  try {
    const formData = new FormData()
    
    const file = new File([markdownContent], 'content.md', { type: 'text/markdown' })
    formData.append('file', file)
    formData.append('output_format', outputFormat)
    
    const response = await api.post('/chat/reverse-convert', formData, {
      responseType: 'blob',
      headers: {
        'Content-Type': undefined
      }
    })
    
    if (!(response.data instanceof Blob)) {
      throw new Error('响应数据不是有效的Blob对象')
    }
    
    let filename = `converted_${Date.now()}.${outputFormat}`
    const contentDisposition = response.headers['content-disposition']
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/)
      if (filenameMatch && filenameMatch[1]) {
        filename = decodeURIComponent(filenameMatch[1])
      }
    }
    
    return {
      blob: response.data,
      filename
    }
  } catch (error: any) {
    console.error('Reverse convert error:', error)
    if (error.response?.data instanceof Blob) {
      const text = await error.response.data.text()
      try {
        const jsonError = JSON.parse(text)
        throw new Error(jsonError.message || jsonError.error || '转换失败')
      } catch {
        throw new Error(text || '转换失败')
      }
    }
    throw error
  }
}

/**
 * 下载Blob文件
 * @param blob 文件Blob对象
 * @param filename 文件名
 */
export const downloadBlob = (blob: Blob, filename: string) => {
  if (!blob || !(blob instanceof Blob)) {
    console.error('Invalid blob object:', blob)
    throw new Error('无效的Blob对象')
  }
  
  try {
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    
    setTimeout(() => {
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    }, 100)
  } catch (error) {
    console.error('Download failed:', error)
    throw new Error('文件下载失败')
  }
}
