import { Connector, ConnectorParams, ListConversationsParams, ListMessagesParams, StandardConversation, StandardMessage, ChatRequest, ChatResponse } from './types.js'
import { Readable } from 'stream'



export const createRagflowConnector = (cfg: ConnectorParams): Connector => {
  // 标准化RagFlow基础URL
  let base = (cfg.baseUrl || '').trim()
  if (!base.startsWith('http://') && !base.startsWith('https://')) {
    base = `http://${base}`
  }
  if (base.endsWith('/')) {
    base = base.slice(0, -1)
  }
  
  // 从配置中获取 chat_id（用户在后台配置的 chatId）
  const chatId = cfg.chatId || ''
  
  // 构建API URL的辅助函数
  const buildApiUrl = (baseUrl: string, path: string): string => {
    const normalizedPath = path.startsWith('/') ? path.slice(1) : path
    return `${baseUrl}/${normalizedPath}`
  }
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
        if (!chatId) {
          throw new Error('RagFlow chat_id is not configured')
        }
        
        const url = buildApiUrl(base, `api/v1/chats/${chatId}/completions`)
        
        // 构建请求体，根据 RagFlow API 文档
        const requestBody: any = {
          question: params.message,
          stream: true,
          user_id: params.userId || cfg.userIdentifier
        }
        
        // 如果有 session_id，使用它；否则会自动创建新会话
        if (params.conversationId) {
          requestBody.session_id = params.conversationId
        }
        
        const response = await fetch(url, {
          method: 'POST',
          headers: jsonHeaders,
          body: JSON.stringify(requestBody)
        })
        
        if (!response.ok) {
          const text = await response.text().catch(() => '')
          throw new Error(`RagFlow chat ${response.status}: ${text?.slice(0,200)}`)
        }
        
        // 将Web ReadableStream转换为Node.js ReadableStream
        if (!response.body) {
          throw new Error('No response body from RagFlow API')
        }
        const nodeStream = Readable.fromWeb(response.body as any)
        
        return {
          stream: nodeStream
        }
      } catch (error) {
        console.error('RagFlow chat error:', error)
        throw error
      }
    },
    
    async getConversationHistory(conversationId: string, userId: string): Promise<StandardMessage[]> {
      try {
        if (!chatId) {
          return []
        }
        
        const url = buildApiUrl(base, `api/v1/chats/${chatId}/sessions/${conversationId}`)
        const res = await fetch(url, { headers: authHeaders })
        if (!res.ok) {
          const text = await res.text().catch(() => '')
          throw new Error(`RagFlow get session ${res.status}: ${text?.slice(0,200)}`)
        }
        const data = await res.json() as any
        const session = data?.data
        
        if (!session) {
          return []
        }
        
        // 从 session 的 messages 中提取消息
        const messages = session.messages || []
        return messages.map((m: any) => ({
          id: String(m.id || ''),
          conversationId: String(conversationId),
          role: (m.role || m.sender) === 'user' ? 'user' : 'assistant',
          content: String(m.content || ''),
          createdAt: toIso(session.create_time) || toIso(session.update_time)
        }))
      } catch (error) {
        console.warn('RagFlow getConversationHistory fallback:', error)
        return []
      }
    },
    
    async listConversations(params: ListConversationsParams): Promise<StandardConversation[]> {
      try {
        if (!chatId) {
          return []
        }
        
        const url = new URL(buildApiUrl(base, `api/v1/chats/${chatId}/sessions`))
        
        // 添加查询参数 - 使用请求中的userId而不是配置中的userIdentifier
        if (params.userId) url.searchParams.set('user_id', params.userId)
        if (params.limit) url.searchParams.set('page_size', String(params.limit))
        url.searchParams.set('page', '1')
        url.searchParams.set('desc', 'true')
        
        const res = await fetch(url, { headers: authHeaders })
        if (!res.ok) {
          const text = await res.text().catch(() => '')
          throw new Error(`RagFlow list sessions ${res.status}: ${text?.slice(0,200)}`)
        }
        const data = await res.json() as any
        const list = Array.isArray(data?.data) ? data.data : data
        return (list || []).map((c: any) => ({
          id: String(c.id || ''),
          title: c.name || 'Untitled',
          createdAt: toIso(c.create_time),
          updatedAt: toIso(c.update_time) || toIso(c.create_time)
        }))
      } catch (error) {
        console.warn('RagFlow listConversations fallback:', error)
        return []
      }
    },
    
    async deleteConversation(conversationId: string, userId: string): Promise<{ success: boolean }> {
      try {
        if (!chatId) {
          return { success: false }
        }
        
        const url = buildApiUrl(base, `api/v1/chats/${chatId}/sessions`)
        const res = await fetch(url, {
          method: 'DELETE',
          headers: jsonHeaders,
          body: JSON.stringify({ ids: [conversationId] })
        })
        return { success: res.ok }
      } catch (error) {
        console.error('RagFlow deleteConversation error:', error)
        return { success: false }
      }
    },
    
    async listMessages(params: ListMessagesParams): Promise<StandardMessage[]> {
      return this.getConversationHistory(params.conversationId, params.userId)
    }
  }
}
