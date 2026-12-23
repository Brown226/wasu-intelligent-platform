const STORAGE_KEY = 'chat_cache_v1'

interface CachedConversation {
  id: string
  title: string
  messageCount: number
  createdAt: string
  updatedAt: string
  lastMessage?: any
}

interface CachedMessage {
  id: string
  type: string
  content: string
  timestamp: string
  status: string
  attachments?: any[]
}

interface ChatCacheSchema {
  assistants: Record<
    string,
    {
      conversations: CachedConversation[]
      messages: Record<string, CachedMessage[]>
      lastUpdated: number
    }
  >
}

const load = (): ChatCacheSchema => {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return { assistants: {} }
  }
  try {
    return JSON.parse(raw)
  } catch {
    localStorage.removeItem(STORAGE_KEY)
    return { assistants: {} }
  }
}

const save = (schema: ChatCacheSchema) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(schema))
}

export const getCachedConversations = (assistantId: string) => {
  const schema = load()
  return schema.assistants[assistantId]?.conversations || []
}

export const setCachedConversations = (assistantId: string, conversations: CachedConversation[]) => {
  const schema = load()
  if (!schema.assistants[assistantId]) {
    schema.assistants[assistantId] = {
      conversations: [],
      messages: {},
      lastUpdated: Date.now()
    }
  }
  schema.assistants[assistantId].conversations = conversations
  schema.assistants[assistantId].lastUpdated = Date.now()
  save(schema)
}

export const getCachedMessages = (assistantId: string, conversationId: string) => {
  const schema = load()
  return schema.assistants[assistantId]?.messages?.[conversationId] || []
}

export const setCachedMessages = (
  assistantId: string,
  conversationId: string,
  messages: CachedMessage[]
) => {
  const schema = load()
  if (!schema.assistants[assistantId]) {
    schema.assistants[assistantId] = {
      conversations: [],
      messages: {},
      lastUpdated: Date.now()
    }
  }
  schema.assistants[assistantId].messages[conversationId] = messages
  schema.assistants[assistantId].lastUpdated = Date.now()
  save(schema)
}

export const deleteConversationFromCache = (assistantId: string, conversationId: string) => {
  const schema = load()
  const assistant = schema.assistants[assistantId]
  if (!assistant) return
  assistant.conversations = assistant.conversations.filter(c => c.id !== conversationId)
  delete assistant.messages[conversationId]
  assistant.lastUpdated = Date.now()
  save(schema)
}
