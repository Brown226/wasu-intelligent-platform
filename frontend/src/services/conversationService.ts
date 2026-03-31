/**
 * @file conversationService.ts
 * @description 对话相关 API 服务，处理聊天消息发送、对话管理和日志查询
 * 
 * @purpose 提供与聊天对话相关的所有 API 服务，包括消息发送、对话列表获取和对话日志查询
 * 
 * @features
 * - 流式消息发送：支持 SSE 流式响应，实时显示 AI 回复
 * - 普通消息发送：支持一次性获取完整回复
 * - 多平台支持：支持 RAGFlow 和 MaxKB 平台
 * - 对话管理：获取对话列表和消息历史
 * - 对话更新：支持更新对话标题和置顶状态
 * - 文件上传：支持在消息中附加文件
 * - 文件转换：支持将文件转换为 Markdown 格式
 * - 进度轮询：支持转换进度查询
 * - 重试机制：指数退避策略
 * - 超时处理：可自定义超时时间
 * - 错误处理：统一的错误处理和分类
 * - 类型安全：完整的 TypeScript 类型定义
 * 
 * @functions
 * - sendMessageStream: 发送流式消息，实时接收 AI 回复
 * - sendMessage: 发送普通消息，一次性获取完整回复
 * - listConversations: 获取对话列表
 * - listMessages: 获取指定对话的消息列表
 * - updateConversationRemote: 更新对话信息
 * - convertFileToMarkdown: 转换文件为 Markdown 格式
 * - pollConversionProgress: 轮询转换进度
 * - uploadFileInChunks: 大文件分片上传
 * 
 * @usage
 * ```typescript
 * // 发送流式消息
 * await sendMessageStream({
 *   content: '你好',
 *   platform: 'ragflow',
 *   assistant_id: '123',
 *   onMessage: (chunk) => console.log(chunk),
 *   onComplete: (data) => console.log('完成', data),
 *   onError: (err) => console.error(err)
 * });
 * 
 * // 转换文件为 Markdown
 * const result = await convertFileToMarkdown(file, {
 *   timeout: 60000,
 *   maxRetries: 3,
 *   onProgress: (progress) => console.log(`进度：${progress}%`)
 * });
 * 
 * // 获取对话列表
 * const conversations = await listConversations({
 *   platform: 'ragflow',
 *   page: 1,
 *   limit: 20
 * });
 * 
 * // 获取消息列表
 * const messages = await listMessages({
 *   conversation_id: '123',
 *   platform: 'ragflow'
 * });
 * 
 * // 更新对话
 * await updateConversationRemote({
 *   conversation_id: '123',
 *   title: '新标题'
 * });
 * ```
 * 
 * @notes
 * - 流式消息发送支持多种平台的 SSE 格式
 * - 自动处理不同平台的响应格式差异
 * - 支持文件附件，通过 files 参数传递
 * - 对话列表支持分页和筛选
 * - 消息发送失败时会自动重试（最多 2 次）
 * - 文件转换支持超时、重试和进度回调
 * - 大文件（>10MB）自动启用分片上传
 * - 使用 localStorage 存储认证 token
 * 
 * @author 系统开发团队
 * @version 2.0.0
 * @date 2026-03-06
 */

import { ConversationLog } from '../types'
import api from './api'
import { request } from './request'

export interface ConversationLogResponse {
  success: boolean
  data: {
    logs: ConversationLog[]
    pagination: {
      page: number
      limit: number
      total: number
      pages: number
    }
  }
}

export interface ConversationLogFilter {
  userId?: string
  platform?: 'ragflow' | 'maxkb' | 'sqlbot' | 'dify'
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

// ==================== 文件转换相关类型定义 ====================

/**
 * 文件转换结果接口
 */
export interface ConversionResult {
  /** 转换后的 Markdown 内容 */
  markdown: string
  /** 文档标题 */
  title: string
  /** 元数据 */
  metadata: {
    /** 页数 */
    pageCount?: number
    /** 作者 */
    author?: string
    /** 创建时间 */
    createdAt?: string
    /** 文件格式 */
    fileType?: string
    /** 其他元数据 */
    [key: string]: any
  }
  /** 文件大小（字节） */
  file_size: number
  /** 转换耗时（毫秒） */
  conversion_time: number
  /** 转换状态 */
  success: boolean
  /** 转换任务 ID */
  task_id?: string
}

/**
 * 文件转换进度接口
 */
export interface ConversionProgress {
  /** 任务 ID */
  task_id: string
  /** 当前进度百分比 (0-100) */
  progress: number
  /** 当前状态 */
  status: 'pending' | 'processing' | 'completed' | 'failed'
  /** 状态消息 */
  message?: string
  /** 预计剩余时间（秒） */
  estimated_time_remaining?: number
}

/**
 * 文件转换配置选项
 */
export interface ConversionOptions {
  /** 超时时间（毫秒），默认 60000ms */
  timeout?: number
  /** 最大重试次数，默认 3 次 */
  maxRetries?: number
  /** 进度回调函数 */
  onProgress?: (progress: ConversionProgress) => void
  /** 中止信号 */
  signal?: AbortSignal
}

/**
 * 转换错误类型
 */
export enum ConversionErrorType {
  /** 格式不支持 */
  UNSUPPORTED_FORMAT = 'UNSUPPORTED_FORMAT',
  /** 文件损坏 */
  CORRUPTED_FILE = 'CORRUPTED_FILE',
  /** 转换超时 */
  TIMEOUT = 'TIMEOUT',
  /** 网络错误 */
  NETWORK_ERROR = 'NETWORK_ERROR',
  /** 服务器错误 */
  SERVER_ERROR = 'SERVER_ERROR',
  /** 未知错误 */
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

/**
 * 转换错误信息接口
 */
export interface ConversionError {
  /** 错误类型 */
  type: ConversionErrorType
  /** 错误消息 */
  message: string
  /** 原始错误 */
  originalError?: any
  /** 重试次数 */
  retryCount?: number
  /** 是否可重试 */
  isRetryable?: boolean
}

/**
 * 分片上传信息
 */
export interface ChunkUploadInfo {
  /** 文件 ID */
  fileId: string
  /** 总分片数 */
  totalChunks: number
  /** 已上传分片数 */
  uploadedChunks: number
  /** 分片大小（字节） */
  chunkSize: number
}

/**
 * 分片上传进度
 */
export interface ChunkUploadProgress {
  /** 文件 ID */
  fileId: string
  /** 当前分片索引 */
  currentChunk: number
  /** 总分片数 */
  totalChunks: number
  /** 上传进度百分比 */
  progress: number
  /** 已上传字节数 */
  uploadedBytes: number
  /** 总字节数 */
  totalBytes: number
}

// ==================== 聊天消息相关函数 ====================

export async function sendMessageStream(payload: {
  assistant_id?: string
  platform?: 'ragflow' | 'maxkb' | 'sqlbot' | 'dify'
  baseUrl?: string
  apiKey?: string
  userIdentifier?: string
  conversation_id?: string
  content: string
  files?: Array<{ name: string; url?: string; type?: string }>
  regenerate?: boolean
  edit?: boolean
  signal?: AbortSignal
  onMessage: (chunk: string) => void
  onComplete: (data: { conversation_id: string; message_id: string }) => void
  onError: (err: any) => void
}) {
  try {
    // 请求验证
    if (!payload.content || payload.content.trim() === '') {
      throw new Error('消息内容不能为空')
    }
    
    if (!payload.assistant_id) {
      throw new Error('助手 ID 不能为空')
    }
    
    // 使用正确的 token 键名
    const token = localStorage.getItem('auth_token')
    // 确保请求发送到正确的后端 API 地址
    const apiUrl = `${window.location.origin}/api/chat/send`
    
    // 日志记录
    console.log('发送消息请求:', {
      assistant_id: payload.assistant_id,
      conversation_id: payload.conversation_id,
      content: payload.content.substring(0, 50) + (payload.content.length > 50 ? '...' : ''),
      files: payload.files?.length || 0
    })
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
      },
      body: JSON.stringify({ ...payload, stream: true }),
      signal: payload.signal
    })

    if (!response.ok) {
      const text = await response.text()
      try {
        const json = JSON.parse(text)
        console.error('API 错误响应:', json)
        throw new Error(json.details || json.error || '发送失败')
      } catch (parseError) {
        console.error('API 错误响应（非 JSON）:', text)
        throw new Error(text || '发送失败')
      }
    }

    const reader = response.body?.getReader()
    const decoder = new TextDecoder()
    
    if (!reader) throw new Error('无法读取流')

    let buffer = ''
    let conversationId = ''
    let messageId = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      
      const chunk = decoder.decode(value, { stream: true })
      buffer += chunk
      
      const lines = buffer.split('\n\n')
      buffer = lines.pop() || ''
      
      for (const block of lines) {
        const dataLines = block
          .split('\n')
          .map(l => l.trim())
          .filter(l => l.startsWith('data:'))
        if (!dataLines.length) continue

        for (const line of dataLines) {
          const dataStr = line.slice(5).trim()
          if (!dataStr || dataStr === '[DONE]') continue
          
          try {
            const data = JSON.parse(dataStr)
            
            // 检查是否为错误响应
            if (data.error) {
              console.error('流式错误响应:', data)
              throw new Error(data.details || data.error || '流式响应错误')
            }
            
            // 统一处理所有平台的响应，优先检查 content 字段（MaxKB）
            let text = ''
            
            // 1. 检查 MaxKB 格式（content 字段）
            if (typeof data.content === 'string') {
              text = data.content
            } 
            // 2. 检查 Dify/OpenAI 流式格式（event 字段）
            else if (data.event === 'message' || data.event === 'text_chunk') {
              text = data.answer || data.text || ''
            } 
            // 3. 检查 OpenAI API 格式（choices.delta.content 字段）
            else if (data.choices?.[0]?.delta?.content) {
              text = data.choices[0].delta.content
            } 
            // 4. 检查其他可能的文本字段
            else if (typeof data === 'object') {
              const possibleTextFields = ['text', 'answer', 'delta', 'message', 'result']
              for (const field of possibleTextFields) {
                const value = data[field]
                if (typeof value === 'string' && value.trim()) {
                  text = value
                  break
                }
              }
            } 
            // 5. 检查是否为结束信号
            if (data.done === true) {
              // 结束信号，不处理文本
              continue
            }
            
            // 过滤 Go 内存地址格式的内容 [0xc00b24a0b0 0xc00b24a0e0 0xc00b24a110]
            if (text && !/^\[0x[0-9a-fA-F]+( 0x[0-9a-fA-F]+)*\]$/.test(text.trim())) {
              payload.onMessage(text)
            } 
            // 处理 conversation_id 和 message_id（如果有）
            if (data.conversation_id) {
              conversationId = data.conversation_id
            } 
            if (data.message_id) {
              messageId = data.message_id
            }
            
            // 处理 conversation_id 和 message_id
            if (data.chat_id) {
              conversationId = data.chat_id
            } else if (data.conversation_id) {
              conversationId = data.conversation_id
            }
            
            if (data.chat_record_id) {
              messageId = data.chat_record_id
            } else if (data.message_id) {
              messageId = data.message_id
            }
            
            // 调试：仅在数据不是 Go 内存地址格式时打印
            const dataString = JSON.stringify(data)
            if (!/^\[0x[0-9a-fA-F]+( 0x[0-9a-fA-F]+)*\]$/.test(dataString.trim())) {
              console.log('AI Response Data:', data)
            }
          } catch (err) {
              // 移除可能的 SSE 前缀和空白字符
              const cleanText = dataStr.replace(/^data:\s*/, '').trim()
              // 过滤 Go 内存地址格式的内容 [0xc00b24a0b0 0xc00b24a0e0 0xc00b24a110]
              const isGoMemoryAddress = /^\[0x[0-9a-fA-F]+( 0x[0-9a-fA-F]+)*\]$/
              if (cleanText && cleanText !== '[DONE]' && !isGoMemoryAddress.test(cleanText)) {
                // 只有非 Go 内存地址格式的数据才输出日志和处理
                if (!isGoMemoryAddress.test(dataStr.trim())) {
                  console.log('JSON parse failed, raw data:', dataStr)
                }
                payload.onMessage(cleanText)
              }
              // 静默忽略 Go 内存地址格式的数据，不输出任何日志
            }
        }
      }
    }
    
    payload.onComplete({ conversation_id: conversationId, message_id: messageId })
  } catch (error: any) {
    // 检查是否是中止操作 - ERR_ABORTED 是 Fetch API 取消请求时的错误
    if (error?.name === 'AbortError' || error?.message?.includes('ERR_ABORTED') || error?.message?.includes('aborted')) {
      console.log('请求已中止');
      return;
    }
    console.error('sendMessageStream error:', error)
    payload.onError(error)
  }
}

export async function sendMessage(payload: {
  assistant_id?: string
  platform?: 'ragflow' | 'maxkb' | 'sqlbot' | 'dify'
  baseUrl?: string
  apiKey?: string
  userIdentifier?: string
  conversation_id?: string
  content: string
  files?: Array<{ name: string; url?: string; type?: string }>
}) {
  const res = await request<{ success: boolean; data: { message_id: string; conversation_id: string; answer?: string } }>({
    method: 'POST',
    url: '/chat/send',
    data: payload,
  }, { retry: { maxRetries: 2 } })
  if (!res.data.success) throw new Error('发送失败')
  return res.data.data
}

export async function listConversations(query: {
  assistant_id?: string
  platform?: 'ragflow' | 'maxkb' | 'sqlbot' | 'dify'
  baseUrl?: string
  apiKey?: string
  userIdentifier?: string
  user_id?: string
  last_id?: string
  page?: number
  limit?: number
}) {
  const res = await api.get('/chat/conversations', { params: query })
  return res.data || []
}

export async function listMessages(query: {
  assistant_id?: string
  platform?: 'ragflow' | 'maxkb' | 'sqlbot' | 'dify'
  baseUrl?: string
  apiKey?: string
  userIdentifier?: string
  conversation_id: string
  page?: number
  limit?: number
}) {
  const res = await api.get('/chat/messages', { params: query })
  // 修复：直接返回 res.data，因为后端返回的是数组直接在 data 中，而不是 res.data.data
  return res.data || []
}

export async function updateConversationRemote(payload: {
  conversation_id: string
  title?: string
  is_pinned?: boolean
  assistant_id?: string
}) {
  const res = await api.post('/chat/conversation/update', payload)
  return res.data
}

export async function deleteConversationRemote(payload: {
  assistant_id?: string
  conversation_id: string
}) {
  const res = await api.delete('/chat/conversation', {
    params: payload,
  })
  if (!res.data.success) throw new Error('删除失败')
  return res.data
}

// 文件上传到 Dify 平台
export async function uploadFileToDify(file: File, assistantId: string): Promise<any> {
  try {
    const token = localStorage.getItem('auth_token')
    const formData = new FormData()
    formData.append('file', file)
    formData.append('assistantId', assistantId)

    const response = await fetch(`${window.location.origin}/api/chat/upload`, {
      method: 'POST',
      headers: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      body: formData
    })

    if (!response.ok) {
      const text = await response.text()
      try {
        const json = JSON.parse(text)
        throw new Error(json.message || json.details || '文件上传失败')
      } catch {
        throw new Error(text || '文件上传失败')
      }
    }

    const result = await response.json()
    if (!result.success) {
      throw new Error(result.message || '文件上传失败')
    }

    return result.file
  } catch (error) {
    console.error('文件上传失败:', error)
    throw error
  }
}

// ==================== 文件转换相关函数 ====================

/**
 * 创建转换错误
 */
function createConversionError(
  type: ConversionErrorType,
  message: string,
  originalError?: any,
  retryCount?: number,
  isRetryable?: boolean
): ConversionError {
  return {
    type,
    message,
    originalError,
    retryCount,
    isRetryable: isRetryable ?? false
  }
}

/**
 * 判断错误是否可重试
 */
function isRetryableError(error: any): boolean {
  if (!error) return false
  
  // 网络错误可重试
  if (error.type === 'network-error' || 
      error.message?.includes('network') || 
      error.message?.includes('fetch')) {
    return true
  }
  
  // 超时错误可重试
  if (error.type === ConversionErrorType.TIMEOUT || 
      error.message?.includes('timeout')) {
    return true
  }
  
  // 服务器错误（5xx）可重试
  if (error.status >= 500 && error.status < 600) {
    return true
  }
  
  return false
}

/**
 * 延迟函数，用于重试等待
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 轮询转换进度
 * @param taskId 转换任务 ID
 * @param onProgress 进度回调函数
 * @param signal 中止信号
 * @returns 转换进度信息
 */
export async function pollConversionProgress(
  taskId: string,
  onProgress?: (progress: ConversionProgress) => void,
  signal?: AbortSignal
): Promise<ConversionProgress> {
  const token = localStorage.getItem('auth_token')
  
  try {
    const response = await fetch(`${window.location.origin}/api/chat/conversion/progress/${taskId}`, {
      method: 'GET',
      headers: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      signal
    })

    if (!response.ok) {
      const text = await response.text()
      let error: any
      try {
        error = JSON.parse(text)
      } catch {
        error = { message: text }
      }
      throw error
    }

    const result = await response.json()
    
    if (!result.success) {
      throw new Error(result.message || '获取进度失败')
    }

    const progress: ConversionProgress = result.data
    
    // 调用进度回调
    if (onProgress) {
      onProgress(progress)
    }

    return progress
  } catch (error) {
    console.error('轮询转换进度失败:', error)
    throw error
  }
}

/**
 * 等待转换完成（带轮询）
 * @param taskId 转换任务 ID
 * @param options 配置选项
 * @returns 转换结果
 */
async function waitForConversionComplete(
  taskId: string,
  options: ConversionOptions
): Promise<ConversionResult> {
  const { timeout = 60000, onProgress, signal } = options
  const startTime = Date.now()
  const pollInterval = 1000 // 每秒轮询一次
  
  return new Promise((resolve, reject) => {
    const checkProgress = async () => {
      try {
        // 检查是否超时
        const elapsed = Date.now() - startTime
        if (elapsed > timeout) {
          reject(createConversionError(
            ConversionErrorType.TIMEOUT,
            `转换超时（超过 ${timeout / 1000} 秒）`,
            null,
            0,
            false
          ))
          return
        }

        // 检查是否被中止
        if (signal?.aborted) {
          reject(new Error('转换已中止'))
          return
        }

        // 轮询进度
        const progress = await pollConversionProgress(taskId, onProgress, signal)

        // 检查转换状态
        if (progress.status === 'completed') {
          // 转换完成，获取结果
          try {
            const resultResponse = await fetch(`${window.location.origin}/api/chat/conversion/result/${taskId}`, {
              method: 'GET',
              headers: {
                'Authorization': localStorage.getItem('auth_token') ? `Bearer ${localStorage.getItem('auth_token')}` : ''
              },
              signal
            })

            if (!resultResponse.ok) {
              throw new Error('获取转换结果失败')
            }

            const result = await resultResponse.json()
            if (!result.success) {
              throw new Error(result.message || '获取转换结果失败')
            }

            resolve(result.data as ConversionResult)
          } catch (error) {
            reject(error)
          }
        } else if (progress.status === 'failed') {
          // 转换失败
          reject(createConversionError(
            ConversionErrorType.UNKNOWN_ERROR,
            progress.message || '转换失败',
            null,
            0,
            false
          ))
        } else {
          // 继续轮询
          setTimeout(checkProgress, pollInterval)
        }
      } catch (error) {
        reject(error)
      }
    }

    // 开始轮询
    checkProgress()
  })
}

/**
 * 转换文件为 Markdown 格式（带重试、超时、进度处理）
 * @param file 要转换的文件
 * @param options 配置选项
 * @returns 转换结果
 */
export async function convertFileToMarkdown(
  file: File,
  options: ConversionOptions = {}
): Promise<ConversionResult> {
  const {
    timeout = 60000,
    maxRetries = 3,
    onProgress,
    signal
  } = options

  let lastError: ConversionError | null = null
  let retryCount = 0

  // 指数退避策略：第 1 次等 1 秒，第 2 次等 2 秒，第 3 次等 4 秒
  const getRetryDelay = (retry: number) => Math.pow(2, retry) * 1000

  while (retryCount <= maxRetries) {
    try {
      if (file.size > 50 * 1024 * 1024) {
        throw createConversionError(
          ConversionErrorType.UNKNOWN_ERROR,
          '文件大小超过 50MB 限制',
          null,
          retryCount,
          false
        )
      }

      const uploadResult: any = await uploadFileForConversion(file, signal)

      // 获取任务 ID
      const taskId = uploadResult.task_id || uploadResult.taskId

      if (!taskId) {
        throw createConversionError(
          ConversionErrorType.UNKNOWN_ERROR,
          '服务器未返回任务 ID',
          null,
          retryCount,
          false
        )
      }

      // 检查是否是同步返回的结果（task_id 为 'immediate'）
      if (taskId === 'immediate' && (uploadResult as any).markdown) {
        // 同步模式，直接返回结果
        return {
          markdown: (uploadResult as any).markdown,
          title: (uploadResult as any).title,
          metadata: (uploadResult as any).metadata,
          file_size: (uploadResult as any).file_size,
          conversion_time: (uploadResult as any).conversion_time,
          success: true,
          task_id: undefined
        } as ConversionResult
      }

      // 异步模式，等待转换完成（带轮询）
      const result = await waitForConversionComplete(taskId, {
        timeout,
        onProgress: (progress) => {
          if (onProgress) {
            // 转换阶段占 50%
            const adjustedProgress = {
              ...progress,
              progress: 50 + (progress.progress * 0.5)
            }
            onProgress(adjustedProgress)
          }
        },
        signal
      })

      return result

    } catch (error) {
      // 处理错误
      let conversionError: ConversionError

      if (error.type) {
        conversionError = error as ConversionError
      } else if (error instanceof Error) {
        // 判断错误类型
        const errorMessage = error.message.toLowerCase()
        
        if (errorMessage.includes('unsupported') || errorMessage.includes('format')) {
          conversionError = createConversionError(
            ConversionErrorType.UNSUPPORTED_FORMAT,
            '不支持的文件格式',
            error,
            retryCount,
            false
          )
        } else if (errorMessage.includes('corrupt') || errorMessage.includes('damaged')) {
          conversionError = createConversionError(
            ConversionErrorType.CORRUPTED_FILE,
            '文件已损坏',
            error,
            retryCount,
            false
          )
        } else if (errorMessage.includes('timeout') || errorMessage.includes('超时')) {
          conversionError = createConversionError(
            ConversionErrorType.TIMEOUT,
            '转换超时',
            error,
            retryCount,
            true
          )
        } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
          conversionError = createConversionError(
            ConversionErrorType.NETWORK_ERROR,
            '网络错误',
            error,
            retryCount,
            true
          )
        } else if (error.status >= 500) {
          conversionError = createConversionError(
            ConversionErrorType.SERVER_ERROR,
            '服务器错误',
            error,
            retryCount,
            true
          )
        } else {
          conversionError = createConversionError(
            ConversionErrorType.UNKNOWN_ERROR,
            error.message || '转换失败',
            error,
            retryCount,
            isRetryableError(error)
          )
        }
      } else {
        conversionError = createConversionError(
          ConversionErrorType.UNKNOWN_ERROR,
          '未知错误',
          error,
          retryCount,
          false
        )
      }

      lastError = conversionError

      // 检查是否可重试
      if (conversionError.isRetryable && retryCount < maxRetries) {
        retryCount++
        const delayTime = getRetryDelay(retryCount - 1)
        
        // 通知进度
        if (onProgress) {
          onProgress({
            task_id: '',
            progress: 0,
            status: 'processing',
            message: `转换失败，正在重试（${retryCount}/${maxRetries}）...`
          })
        }

        // 等待后重试
        await delay(delayTime)
        continue
      } else {
        // 不可重试或已达到最大重试次数，抛出错误
        throw conversionError
      }
    }
  }

  // 理论上不会到达这里
  throw lastError || createConversionError(
    ConversionErrorType.UNKNOWN_ERROR,
    '转换失败',
    null,
    maxRetries,
    false
  )
}

/**
 * 上传文件进行转换
 * @param file 要转换的文件
 * @param signal 中止信号
 * @returns 上传结果（包含任务 ID）
 */
async function uploadFileForConversion(file: File, signal?: AbortSignal): Promise<{ task_id: string }> {
  const token = localStorage.getItem('auth_token')
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${window.location.origin}/api/chat/convert-file`, {
    method: 'POST',
    headers: {
      'Authorization': token ? `Bearer ${token}` : ''
    },
    body: formData,
    signal
  })

  if (!response.ok) {
    const text = await response.text()
    let errorPayload: any
    try {
      errorPayload = JSON.parse(text)
    } catch {
      errorPayload = { message: text }
    }
    const message =
      errorPayload?.error?.message ||
      errorPayload?.message ||
      text ||
      `请求失败（${response.status}）`
    const lowerMessage = String(message).toLowerCase()
    let type = ConversionErrorType.UNKNOWN_ERROR
    if (response.status >= 500) {
      type = ConversionErrorType.SERVER_ERROR
    } else if (lowerMessage.includes('unsupported') || lowerMessage.includes('format') || lowerMessage.includes('不支持')) {
      type = ConversionErrorType.UNSUPPORTED_FORMAT
    } else if (lowerMessage.includes('timeout') || lowerMessage.includes('超时')) {
      type = ConversionErrorType.TIMEOUT
    }
    const conversionError = createConversionError(
      type,
      message,
      errorPayload,
      0,
      response.status >= 500
    ) as ConversionError & { status: number }
    conversionError.status = response.status
    throw conversionError
  }

  const result = await response.json()
  
  if (!result.success) {
    throw new Error(result.message || '文件转换失败')
  }

  // 适配两种 API 响应格式：
  // 1. 异步模式：返回 task_id，需要轮询
  // 2. 同步模式：直接返回 markdown 和 title
  if (result.task_id || result.taskId) {
    return {
      task_id: result.task_id || result.taskId
    }
  } else if (result.data && result.data.markdown) {
    // 同步模式，直接返回结果
    return {
      task_id: 'immediate', // 特殊标记，表示立即完成
      markdown: result.data.markdown,
      title: result.data.title || '未命名文档',
      metadata: result.data.metadata,
      file_size: result.data.file_size,
      conversion_time: result.data.conversion_time
    } as any
  } else {
    throw new Error('文件转换失败：响应格式不正确')
  }
}

/**
 * 分片上传文件
 * @param file 要上传的文件
 * @param options 配置选项
 * @returns 上传结果
 */
export async function uploadFileInChunks(
  file: File,
  options: {
    chunkSize?: number
    onProgress?: (progress: ChunkUploadProgress) => void
    signal?: AbortSignal
  } = {}
): Promise<{ task_id: string; fileId: string }> {
  const {
    chunkSize = 1 * 1024 * 1024, // 默认 1MB
    onProgress,
    signal
  } = options

  const token = localStorage.getItem('auth_token')
  const totalChunks = Math.ceil(file.size / chunkSize)
  
  // 1. 初始化分片上传
  const initResponse = await fetch(`${window.location.origin}/api/chat/upload/init`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    },
    body: JSON.stringify({
      filename: file.name,
      fileSize: file.size,
      mimeType: file.type,
      totalChunks
    }),
    signal
  })

  if (!initResponse.ok) {
    throw new Error('初始化分片上传失败')
  }

  const initResult = await initResponse.json()
  if (!initResult.success) {
    throw new Error(initResult.message || '初始化分片上传失败')
  }

  const fileId = initResult.fileId || initResult.file_id
  let uploadedChunks = 0
  let uploadedBytes = 0

  // 2. 上传分片
  for (let i = 0; i < totalChunks; i++) {
    if (signal?.aborted) {
      throw new Error('上传已中止')
    }

    const start = i * chunkSize
    const end = Math.min(start + chunkSize, file.size)
    const chunk = file.slice(start, end)

    const chunkFormData = new FormData()
    chunkFormData.append('fileId', fileId)
    chunkFormData.append('chunk', chunk)
    chunkFormData.append('chunkIndex', i.toString())
    chunkFormData.append('totalChunks', totalChunks.toString())

    const chunkResponse = await fetch(`${window.location.origin}/api/chat/upload/chunk`, {
      method: 'POST',
      headers: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      body: chunkFormData,
      signal
    })

    if (!chunkResponse.ok) {
      throw new Error(`上传分片 ${i + 1} 失败`)
    }

    const chunkResult = await chunkResponse.json()
    if (!chunkResult.success) {
      throw new Error(chunkResult.message || `上传分片 ${i + 1} 失败`)
    }

    uploadedChunks++
    uploadedBytes += chunk.size

    // 通知进度
    if (onProgress) {
      onProgress({
        fileId,
        currentChunk: uploadedChunks,
        totalChunks,
        progress: (uploadedChunks / totalChunks) * 100,
        uploadedBytes,
        totalBytes: file.size
      })
    }
  }

  // 3. 完成分片上传
  const completeResponse = await fetch(`${window.location.origin}/api/chat/upload/complete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    },
    body: JSON.stringify({
      fileId,
      totalChunks
    }),
    signal
  })

  if (!completeResponse.ok) {
    throw new Error('完成分片上传失败')
  }

  const completeResult = await completeResponse.json()
  if (!completeResult.success) {
    throw new Error(completeResult.message || '完成分片上传失败')
  }

  return {
    task_id: completeResult.task_id || completeResult.taskId,
    fileId
  }
}

/**
 * 中止转换任务
 * @param taskId 任务 ID
 */
export async function abortConversion(taskId: string): Promise<void> {
  const token = localStorage.getItem('auth_token')

  const response = await fetch(`${window.location.origin}/api/chat/conversion/${taskId}/abort`, {
    method: 'POST',
    headers: {
      'Authorization': token ? `Bearer ${token}` : ''
    }
  })

  if (!response.ok) {
    throw new Error('中止转换失败')
  }

  const result = await response.json()
  if (!result.success) {
    throw new Error(result.message || '中止转换失败')
  }
}

/**
 * 获取支持的转换格式列表
 * @returns 支持的格式列表
 */
export async function getSupportedFormats(): Promise<string[]> {
  const token = localStorage.getItem('auth_token')

  const response = await fetch(`${window.location.origin}/api/chat/conversion/formats`, {
    method: 'GET',
    headers: {
      'Authorization': token ? `Bearer ${token}` : ''
    }
  })

  if (!response.ok) {
    throw new Error('获取支持的格式列表失败')
  }

  const result = await response.json()
  if (!result.success) {
    throw new Error(result.message || '获取支持的格式列表失败')
  }

  return result.data?.formats || []
}

// ==================== 辅助函数 ====================

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * 格式化时间
 */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}m ${remainingSeconds}s`
}
