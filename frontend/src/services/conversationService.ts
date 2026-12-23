/**
 * @file conversationService.ts
 * @description 对话相关API服务，处理聊天消息发送、对话管理和日志查询
 * 
 * @purpose 提供与聊天对话相关的所有API服务，包括消息发送、对话列表获取和对话日志查询
 * 
 * @features
 * - 流式消息发送：支持SSE流式响应，实时显示AI回复
 * - 普通消息发送：支持一次性获取完整回复
 * - 多平台支持：支持Dify、RAGFlow和MaxKB平台
 * - 对话管理：获取对话列表和消息历史
 * - 对话更新：支持更新对话标题和置顶状态
 * - 文件上传：支持在消息中附加文件
 * - 错误处理：统一的错误处理和重试机制
 * - 类型安全：完整的TypeScript类型定义
 * 
 * @functions
 * - sendMessageStream: 发送流式消息，实时接收AI回复
 * - sendMessage: 发送普通消息，一次性获取完整回复
 * - listConversations: 获取对话列表
 * - listMessages: 获取指定对话的消息列表
 * - updateConversationRemote: 更新对话信息
 * 
 * @dependencies
 * - types: ConversationLog类型定义
 * - api: 基础API实例
 * - services/request: 请求工具函数
 * 
 * @usage
 * ```typescript
 * // 发送流式消息
 * await sendMessageStream({
 *   content: '你好',
 *   platform: 'dify',
 *   assistant_id: '123',
 *   onMessage: (chunk) => console.log(chunk),
 *   onComplete: (data) => console.log('完成', data),
 *   onError: (err) => console.error(err)
 * });
 * 
 * // 获取对话列表
 * const conversations = await listConversations({
 *   platform: 'dify',
 *   page: 1,
 *   limit: 20
 * });
 * 
 * // 获取消息列表
 * const messages = await listMessages({
 *   conversation_id: '123',
 *   platform: 'dify'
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
 * - 流式消息发送支持多种平台的SSE格式
 * - 自动处理不同平台的响应格式差异
 * - 支持文件附件，通过files参数传递
 * - 对话列表支持分页和筛选
 * - 消息发送失败时会自动重试（最多2次）
 * - 使用localStorage存储认证token
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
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
  platform?: 'dify' | 'ragflow' | 'maxkb'
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

export async function sendMessageStream(payload: {
  assistant_id?: string
  platform?: 'dify' | 'ragflow' | 'maxkb'
  baseUrl?: string
  apiKey?: string
  userIdentifier?: string
  conversation_id?: string
  content: string
  files?: Array<{ name: string; url?: string; type?: string }>
  regenerate?: boolean
  edit?: boolean
  onMessage: (chunk: string) => void
  onComplete: (data: { conversation_id: string; message_id: string }) => void
  onError: (err: any) => void
}) {
  const token = localStorage.getItem('assistant_token')
  // 确保请求发送到正确的后端API地址
  const apiUrl = `${window.location.origin}/api/chat/send`
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    },
    body: JSON.stringify({ ...payload, stream: true })
  })

  if (!response.ok) {
    const text = await response.text()
    try {
      const json = JSON.parse(text)
      throw new Error(json.error || '发送失败')
    } catch {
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
          if (payload.platform === 'maxkb') {
            const text = typeof data.content === 'string' ? data.content : ''
            if (text) {
              payload.onMessage(text)
            }
            if (data.chat_id) {
              conversationId = data.chat_id
            }
            if (data.chat_record_id) {
              messageId = data.chat_record_id
            }
            continue
          }
          
          // Dify / SSE 格式
          if (data.event === 'message' || data.event === 'text_chunk') {
            const text = data.answer || data.text || ''
            if (text) payload.onMessage(text)
            if (data.conversation_id) conversationId = data.conversation_id
            if (data.message_id) messageId = data.message_id
          } else if (data.event === 'message_end' || data.event === 'stream_end') {
            if (data.conversation_id) conversationId = data.conversation_id
            if (data.message_id) messageId = data.message_id
          } else if (data.choices?.[0]?.delta?.content) {
            payload.onMessage(data.choices[0].delta.content)
          }
        } catch {
          // 如果不是 JSON，直接透传
          payload.onMessage(dataStr)
        }
      }
    }
  }
  
  payload.onComplete({ conversation_id: conversationId, message_id: messageId })
}

export async function sendMessage(payload: {
  assistant_id?: string
  platform?: 'dify' | 'ragflow' | 'maxkb'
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
  platform?: 'dify' | 'ragflow' | 'maxkb'
  baseUrl?: string
  apiKey?: string
  userIdentifier?: string
  last_id?: string
  page?: number
  limit?: number
}) {
  const res = await api.get('/chat/conversations', { params: query })
  return res.data.data || []
}

export async function listMessages(query: {
  assistant_id?: string
  platform?: 'dify' | 'ragflow' | 'maxkb'
  baseUrl?: string
  apiKey?: string
  userIdentifier?: string
  conversation_id: string
  page?: number
  limit?: number
}) {
  const res = await api.get('/chat/messages', { params: query })
  return res.data.data || []
}

export async function updateConversationRemote(payload: {
  conversation_id: string
  title?: string
  is_pinned?: boolean
}) {
  const res = await api.post('/chat/conversation/update', payload)
  return res.data
}

export async function uploadFileToDify(file: File, assistantId: string, onProgress?: (progress: number) => void) {
  const token = localStorage.getItem('assistant_token')
  const formData = new FormData()
  formData.append('file', file)
  formData.append('assistant_id', assistantId)

  const response = await fetch(`${window.location.origin}/api/chat/upload`, {
    method: 'POST',
    headers: {
      'Authorization': token ? `Bearer ${token}` : ''
    },
    body: formData
  })

  if (!response.ok) {
    throw new Error('文件上传失败')
  }

  return response.json()
}

export async function convertFileToMarkdown(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)

  const token = localStorage.getItem('assistant_token')
  const response = await fetch(`${window.location.origin}/api/chat/convert`, {
    method: 'POST',
    headers: {
      'Authorization': token ? `Bearer ${token}` : ''
    },
    body: formData
  })

  if (!response.ok) {
    throw new Error('文件转换失败')
  }

  const result = await response.json()
  return result.data?.markdown || ''
}
