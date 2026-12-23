import { Connector, ConnectorParams, ListConversationsParams, ListMessagesParams, StandardConversation, StandardMessage } from './types'

export const createDifyConnector = (cfg: ConnectorParams): Connector => {
  const authHeader = { Authorization: `Bearer ${cfg.apiKey}` }
  const base = String(cfg.baseUrl || '').replace(/\/+$/, '').replace(/\/v1$/, '')

  const toIso = (value?: string | number) => {
    if (!value) return undefined
    if (typeof value === 'number') return new Date(value * 1000).toISOString()
    const ts = Date.parse(value)
    return Number.isNaN(ts) ? undefined : new Date(ts).toISOString()
  }

  return {
    async chat(params: any): Promise<any> {
      // 实现聊天方法
      throw new Error('Dify chat method not implemented')
    },

    async getConversationHistory(conversationId: string, userId: string): Promise<StandardMessage[]> {
      const url = new URL('/v1/messages', base)
      
      if (cfg.userIdentifier) url.searchParams.set('user', cfg.userIdentifier)
      url.searchParams.set('conversation_id', conversationId)
      
      const res = await fetch(url, { headers: authHeader })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`Dify messages ${res.status}: ${text?.slice(0,200)}`)
      }
      
      const data = await res.json() as any
      const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []
      return (list || []).map((m: any) => ({
        id: String(m.id || m.uid),
        conversationId: String(conversationId),
        role: (m.role || m.sender) === 'user' ? 'user' : 'assistant',
        content: String(m.content || m.answer || ''),
        createdAt: toIso(m.created_at)
      }))
    },

    async listConversations(params: ListConversationsParams): Promise<StandardConversation[]> {
      const url = new URL('/v1/conversations', base)
      
      if (cfg.userIdentifier) url.searchParams.set('user', cfg.userIdentifier)
      if (params.last_id) url.searchParams.set('last_id', params.last_id)
      if (params.limit) url.searchParams.set('limit', String(params.limit))
      
      const res = await fetch(url, { headers: authHeader })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`Dify conversations ${res.status}: ${text?.slice(0,200)}`)
      }
      
      const data = await res.json() as any
      const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []
      return (list || []).map((c: any) => ({
        id: String(c.id || c.uid || c.conversation_id),
        title: c.title,
        createdAt: toIso(c.created_at),
        updatedAt: toIso(c.updated_at) || toIso(c.created_at)
      }))
    },

    async deleteConversation(conversationId: string, userId: string): Promise<{ success: boolean }> {
      const url = new URL(`/v1/conversations/${conversationId}`, base)
      
      const res = await fetch(url, { 
        method: 'DELETE',
        headers: authHeader 
      })
      
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`Dify delete conversation ${res.status}: ${text?.slice(0,200)}`)
      }
      
      return { success: true }
    },

    async listMessages(params: ListMessagesParams): Promise<StandardMessage[]> {
      const url = new URL('/v1/messages', base)
      
      if (cfg.userIdentifier) url.searchParams.set('user', cfg.userIdentifier)
      url.searchParams.set('conversation_id', params.conversationId)
      if (params.limit) url.searchParams.set('limit', String(params.limit))
      
      const res = await fetch(url, { headers: authHeader })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`Dify messages ${res.status}: ${text?.slice(0,200)}`)
      }
      
      const data = await res.json() as any
      const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []
      return (list || []).map((m: any) => ({
        id: String(m.id || m.uid),
        conversationId: String(params.conversationId),
        role: (m.role || m.sender) === 'user' ? 'user' : 'assistant',
        content: String(m.content || m.answer || ''),
        createdAt: toIso(m.created_at)
      }))
    }
  }
}
