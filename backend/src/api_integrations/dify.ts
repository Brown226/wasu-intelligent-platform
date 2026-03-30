import { Connector, ConnectorParams, ListConversationsParams, ListMessagesParams, StandardConversation, StandardMessage, ChatRequest, ChatResponse } from './types.js'
import { Readable } from 'stream'
import fs from 'fs'
import path from 'path'
import FormData from 'form-data'

export const normalizeDifyBaseUrl = (baseUrl: string | undefined): string => {
  const raw = String(baseUrl || 'https://api.dify.ai/v1').trim()
  // 只做最基本的清理：移除结尾的斜杠
  // 保持用户配置的完整URL结构不变
  let normalized = raw.replace(/\/+$/, '')
  return normalized
}

// 文件上传到Dify平台
export const uploadFileToDify = async (baseUrl: string, apiKey: string, userId: string, filePath: string, fileName?: string): Promise<any> => {
  try {
    // 构建正确的API URL
    let apiUrl = normalizeDifyBaseUrl(baseUrl)
    if (!apiUrl.endsWith('/v1')) {
      if (apiUrl.endsWith('/')) {
        apiUrl += 'v1'
      } else {
        apiUrl += '/v1'
      }
    }
    
    const url = `${apiUrl}/files/upload`
    
    // 创建FormData
    const formData = new FormData()
    formData.append('user', userId)
    
    // 添加文件
    const actualFileName = fileName || path.basename(filePath)
    formData.append('file', fs.createReadStream(filePath), {
      filename: actualFileName,
      contentType: getMimeType(actualFileName)
    })
    
    // 发送请求
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        ...formData.getHeaders()
      },
      body: formData
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`文件上传失败 ${response.status}: ${errorText}`)
    }
    
    const result = await response.json()
    return result
  } catch (error) {
    console.error('文件上传到Dify失败:', error)
    throw error
  }
}

// 根据文件扩展名获取MIME类型
const getMimeType = (fileName: string): string => {
  const ext = path.extname(fileName).toLowerCase()
  const mimeTypes: { [key: string]: string } = {
    // 图片类型
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    
    // 文档类型
    '.txt': 'text/plain',
    '.md': 'text/markdown',
    '.markdown': 'text/markdown',
    '.pdf': 'application/pdf',
    '.html': 'text/html',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.xls': 'application/vnd.ms-excel',
    '.properties': 'text/plain',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.csv': 'text/csv',
    '.eml': 'message/rfc822',
    '.msg': 'application/vnd.ms-outlook',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.xml': 'application/xml',
    '.epub': 'application/epub+zip',
    
    // 音频类型
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.wav': 'audio/wav',
    '.mpga': 'audio/mpeg',
    
    // 视频类型
    '.mp4': 'video/mp4',
    '.mov': 'video/quicktime',
    '.mpeg': 'video/mpeg',
    '.webm': 'video/webm'
  }
  return mimeTypes[ext] || 'application/octet-stream'
}

export const createDifyConnector = (cfg: ConnectorParams): Connector => {
  const base = normalizeDifyBaseUrl(cfg.baseUrl)
  const authHeaders = { Authorization: `Bearer ${cfg.apiKey}` }
  const jsonHeaders = { ...authHeaders, 'Content-Type': 'application/json' }

  const toIso = (value?: string | number) => {
    if (!value) return undefined
    if (typeof value === 'number') return new Date(value * 1000).toISOString()
    const ts = Date.parse(value)
    return Number.isNaN(ts) ? undefined : new Date(ts).toISOString()
  }

  return {
    async chat(params: ChatRequest): Promise<ChatResponse> {
      try {
        // 直接构建URL，避免buildApiUrl函数的问题
        // 构建正确的API URL，确保包含/v1
        let apiUrl = base
        // 如果baseUrl已经包含/v1，直接使用；否则添加/v1
        if (!apiUrl.endsWith('/v1')) {
          if (apiUrl.endsWith('/')) {
            apiUrl += 'v1'
          } else {
            apiUrl += '/v1'
          }
        }
        const url = `${apiUrl}/chat-messages`
        
        const requestBody: any = {
          query: params.message,
          inputs: params.context || {},
          user: params.userId || cfg.userIdentifier || 'anonymous',
          response_mode: 'streaming',
          files: params.files,
          auto_generate_name: true
        }
        
        // 只有当conversationId有值时才添加conversation_id字段
        if (params.conversationId) {
          requestBody.conversation_id = params.conversationId
        }
        
        // 添加重试机制处理网络错误
        const MAX_RETRIES = 3
        const RETRY_DELAY = 1000 // 1 秒
        let response = null
        let lastError = null
        
        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
          try {
            response = await fetch(url, {
              method: 'POST',
              headers: jsonHeaders,
              body: JSON.stringify(requestBody),
              // 添加超时控制
              signal: AbortSignal.timeout(30000) // 30 秒超时
            })
            
            // 如果成功，跳出重试循环
            if (response.ok) {
              break
            }
            
            // 获取错误信息
            const errorText = await response.text()
            
            // 如果是对话不存在，立即重试（不等待）
            if (response.status === 404 && errorText.includes('Conversation Not Exists')) {
              console.info('Conversation not found, retrying without conversation_id')
              const newRequestBody = {
                ...requestBody,
                conversation_id: ''
              }
              response = await fetch(url, {
                method: 'POST',
                headers: jsonHeaders,
                body: JSON.stringify(newRequestBody),
                signal: AbortSignal.timeout(30000)
              })
              if (response.ok) break
            }
            
            // 对于网络相关错误（502, 503, 504），进行指数退避重试
            if ([502, 503, 504].includes(response.status) && attempt < MAX_RETRIES) {
              console.warn(`Dify API returned ${response.status}, retrying... (attempt ${attempt}/${MAX_RETRIES})`)
              await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * attempt))
              continue
            }
            
            // 其他错误，抛出异常
            try {
              const errorData = JSON.parse(errorText)
              if (errorData.message) {
                throw new Error(`Dify chat ${response.status}: ${errorData.message}`)
              }
            } catch (parseError) {
              console.warn('Failed to parse Dify error response as JSON')
            }
            throw new Error(`Dify chat ${response.status}: ${errorText?.slice(0, 200)}`)
            
          } catch (error: any) {
            lastError = error
            
            // 如果是超时或网络错误，进行重试
            if (error.name === 'TimeoutError' || error.name === 'AbortError' || error.message?.includes('fetch failed')) {
              if (attempt < MAX_RETRIES) {
                console.warn(`Network error or timeout, retrying... (attempt ${attempt}/${MAX_RETRIES})`)
                await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * attempt))
                continue
              }
            }
            
            // 重试用尽，抛出错误
            throw error
          }
        }
        
        // 所有重试失败
        if (!response || !response.ok) {
          throw lastError || new Error('Dify API request failed after all retries')
        }
        
        // 将 Web ReadableStream 转换为 Node.js ReadableStream
        if (!response.body) {
          throw new Error('No response body from Dify API')
        }
        const nodeStream = Readable.fromWeb(response.body as any)
        
        return {
          stream: nodeStream
        }
      } catch (error) {
        console.error('Dify chat error:', error)
        throw error
      }
    },
    
    async getConversationHistory(conversationId: string, userId: string): Promise<StandardMessage[]> {
      return this.listMessages({ conversationId, userId })
    },
    
    async listConversations(params: ListConversationsParams): Promise<StandardConversation[]> {
      try {
        // 构建正确的API URL，确保包含/v1
        let apiUrl = base
        // 如果baseUrl已经包含/v1，直接使用；否则添加/v1
        if (!apiUrl.endsWith('/v1')) {
          if (apiUrl.endsWith('/')) {
            apiUrl += 'v1'
          } else {
            apiUrl += '/v1'
          }
        }
        
        const url = `${apiUrl}/conversations`
        
        // 构建查询参数
        const queryParams = new URLSearchParams({
          user: params.userId || cfg.userIdentifier || 'anonymous',
          limit: params.limit?.toString() || '20'
        })
        
        if (params.last_id) {
          queryParams.append('last_id', params.last_id)
        }
        
        const response = await fetch(`${url}?${queryParams}`, {
          method: 'GET',
          headers: authHeaders
        })
        
        if (!response.ok) {
          const errorText = await response.text()
          throw new Error(`Dify listConversations ${response.status}: ${errorText}`)
        }
        
        const data: any = await response.json()
        
        // 转换为标准格式
        return data.data.map((conv: any) => ({
          id: conv.id,
          title: conv.name || '新对话',
          messageCount: 0, // Dify API doesn't provide message count, set default to 0
          createdAt: new Date(conv.created_at * 1000),
          updatedAt: new Date(conv.updated_at * 1000),
          inputs: conv.inputs,
          status: conv.status,
          introduction: conv.introduction
        }))
      } catch (error) {
        console.error('Dify listConversations error:', error)
        return []
      }
    },
    
    async deleteConversation(conversationId: string, userId: string): Promise<{ success: boolean }> {
      try {
        // 构建正确的API URL，确保包含/v1
        let apiUrl = base
        // 如果baseUrl已经包含/v1，直接使用；否则添加/v1
        if (!apiUrl.endsWith('/v1')) {
          if (apiUrl.endsWith('/')) {
            apiUrl += 'v1'
          } else {
            apiUrl += '/v1'
          }
        }
        
        const url = `${apiUrl}/conversations/${conversationId}`
        
        const response = await fetch(url, {
          method: 'DELETE',
          headers: jsonHeaders,
          body: JSON.stringify({ user: userId })
        })
        
        if (!response.ok) {
          const errorText = await response.text()
          throw new Error(`Dify deleteConversation ${response.status}: ${errorText}`)
        }
        
        return { success: true }
      } catch (error) {
        console.error('Dify deleteConversation error:', error)
        return { success: false }
      }
    },
    
    async listMessages(params: ListMessagesParams): Promise<StandardMessage[]> {
      try {
        // 构建正确的API URL，确保包含/v1
        let apiUrl = base
        // 如果baseUrl已经包含/v1，直接使用；否则添加/v1
        if (!apiUrl.endsWith('/v1')) {
          if (apiUrl.endsWith('/')) {
            apiUrl += 'v1'
          } else {
            apiUrl += '/v1'
          }
        }
        
        const url = `${apiUrl}/messages`
        
        // 构建查询参数
        const queryParams = new URLSearchParams({
          conversation_id: params.conversationId,
          user: params.userId || cfg.userIdentifier || 'anonymous',
          limit: params.limit?.toString() || '20'
        })
        
        const response = await fetch(`${url}?${queryParams}`, {
          method: 'GET',
          headers: authHeaders
        })
        
        if (!response.ok) {
          const errorText = await response.text()
          
          // 如果是404错误，说明对话不存在，返回空数组而不是抛出错误
          if (response.status === 404 && errorText.includes('Conversation Not Exists')) {
            console.info('Dify listMessages: Conversation not found, returning empty array')
            return []
          }
          
          throw new Error(`Dify listMessages ${response.status}: ${errorText}`)
        }
        
        const data: any = await response.json()
        
        // 转换为标准格式
        const messages: StandardMessage[] = []
        
        data.data.forEach((msg: any) => {
          // 添加用户消息
          if (msg.query) {
            messages.push({
              id: msg.id + '_user',
              content: msg.query,
              role: 'user',
              createdAt: new Date(msg.created_at * 1000).toISOString(),
              status: 'sent',
              attachments: msg.message_files?.filter((file: any) => file.belongs_to === 'user').map((file: any) => ({
                id: `${msg.id}_user_${file.id}`,
                type: file.type,
                url: file.url
              })) || []
            })
          }
          
          // 添加助手回复
          if (msg.answer) {
            messages.push({
              id: msg.id + '_assistant',
              content: msg.answer,
              role: 'assistant',
              createdAt: new Date(msg.created_at * 1000).toISOString(),
              status: 'sent',
              attachments: msg.message_files?.filter((file: any) => file.belongs_to === 'assistant').map((file: any) => ({
                id: file.id,
                type: file.type,
                url: file.url
              })) || []
            })
          }
        })
        
        // 按时间戳排序
        messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        
        return messages
      } catch (error) {
        console.error('Dify listMessages error:', error)
        return []
      }
    }
  }
}
