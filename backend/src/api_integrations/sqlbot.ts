import { Connector, ConnectorParams, ListConversationsParams, ListMessagesParams, StandardConversation, StandardMessage } from './types'

export const createSqlbotConnector = (cfg: ConnectorParams): Connector => {
  const headers = { Authorization: `Bearer ${cfg.apiKey}` }

  return {
    async listConversations(params: ListConversationsParams): Promise<StandardConversation[]> {
      const url = new URL('/api/conversations', cfg.baseUrl)
      if (cfg.userIdentifier) url.searchParams.set('user_id', cfg.userIdentifier)
      if (params.page) url.searchParams.set('page', String(params.page))
      if (params.limit) url.searchParams.set('limit', String(params.limit))
      const res = await fetch(url, { headers })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`SQLBot conversations ${res.status}: ${text?.slice(0,200)}`)
      }
      const data = await res.json()
      const list = Array.isArray(data?.data) ? data.data : data?.list || data
      return (list || []).map((c: any) => ({ id: String(c.id), title: c.title, created_at: c.created_at ? new Date((typeof c.created_at === 'number' ? c.created_at * 1000 : Date.parse(c.created_at))).toISOString() : undefined }))
    },
    async listMessages(params: ListMessagesParams): Promise<StandardMessage[]> {
      const url = new URL(`/api/conversations/${params.conversation_id}/messages`, cfg.baseUrl)
      const res = await fetch(url, { headers })
      if (!res.ok) {
        const text = await res.text().catch(() => '')
        throw new Error(`SQLBot messages ${res.status}: ${text?.slice(0,200)}`)
      }
      const data = await res.json()
      const list = Array.isArray(data?.data) ? data.data : data
      return (list || []).map((m: any) => ({
        id: String(m.id),
        conversation_id: String(params.conversation_id),
        role: (m.role || m.sender) === 'user' ? 'user' : 'assistant',
        content: String(m.content || m.answer || ''),
        created_at: m.created_at ? new Date((typeof m.created_at === 'number' ? m.created_at * 1000 : Date.parse(m.created_at))).toISOString() : undefined,
      }))
    }
  }
}
