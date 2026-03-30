const STORAGE_KEY = 'chat_cache_v1'

interface CachedConversation {
  id: string
  title: string
  messageCount: number
  createdAt: string
  updatedAt: string
  lastMessage?: any
  isPinned?: boolean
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
      deletedConversations: string[]
    }
  >
}

const buildCacheKey = (userId: string | undefined, assistantId: string): string => {
  const effectiveUserId = userId || 'anonymous'
  return `${effectiveUserId}_${assistantId}`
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

export const getCachedConversations = (userId: string | undefined, assistantId: string) => {
  const cacheKey = buildCacheKey(userId, assistantId)
  const schema = load()
  return schema.assistants[cacheKey]?.conversations || []
}

export const setCachedConversations = (userId: string | undefined, assistantId: string, conversations: CachedConversation[]) => {
  const cacheKey = buildCacheKey(userId, assistantId)
  const schema = load()
  if (!schema.assistants[cacheKey]) {
    schema.assistants[cacheKey] = {
      conversations: [],
      messages: {},
      lastUpdated: Date.now(),
      deletedConversations: []
    }
  }
  schema.assistants[cacheKey].conversations = conversations
  schema.assistants[cacheKey].lastUpdated = Date.now()
  save(schema)
}

export const getCachedMessages = (userId: string | undefined, assistantId: string, conversationId: string) => {
  const cacheKey = buildCacheKey(userId, assistantId)
  const schema = load()
  return schema.assistants[cacheKey]?.messages?.[conversationId] || []
}

export const setCachedMessages = (
  userId: string | undefined,
  assistantId: string,
  conversationId: string,
  messages: CachedMessage[]
) => {
  const cacheKey = buildCacheKey(userId, assistantId)
  const schema = load()
  if (!schema.assistants[cacheKey]) {
    schema.assistants[cacheKey] = {
      conversations: [],
      messages: {},
      lastUpdated: Date.now(),
      deletedConversations: []
    }
  }
  schema.assistants[cacheKey].messages[conversationId] = messages
  schema.assistants[cacheKey].lastUpdated = Date.now()
  save(schema)
}

// 获取已删除对话ID列表
export const getDeletedConversations = (userId: string | undefined, assistantId: string): string[] => {
  const cacheKey = buildCacheKey(userId, assistantId)
  const schema = load()
  return schema.assistants[cacheKey]?.deletedConversations || []
}

// 添加对话ID到已删除列表
export const addDeletedConversation = (userId: string | undefined, assistantId: string, conversationId: string) => {
  const cacheKey = buildCacheKey(userId, assistantId)
  const schema = load()
  if (!schema.assistants[cacheKey]) {
    schema.assistants[cacheKey] = {
      conversations: [],
      messages: {},
      lastUpdated: Date.now(),
      deletedConversations: []
    }
  }
  if (!schema.assistants[cacheKey].deletedConversations || !schema.assistants[cacheKey].deletedConversations.includes(conversationId)) {
    if (!schema.assistants[cacheKey].deletedConversations) {
      schema.assistants[cacheKey].deletedConversations = [];
    }
    schema.assistants[cacheKey].deletedConversations.push(conversationId)
    schema.assistants[cacheKey].lastUpdated = Date.now()
    save(schema)
  }
}

// 移除已删除对话ID
export const removeDeletedConversation = (userId: string | undefined, assistantId: string, conversationId: string) => {
  const cacheKey = buildCacheKey(userId, assistantId)
  const schema = load()
  if (schema.assistants[cacheKey]) {
    if (!schema.assistants[cacheKey].deletedConversations) {
      schema.assistants[cacheKey].deletedConversations = [];
    }
    schema.assistants[cacheKey].deletedConversations = 
      schema.assistants[cacheKey].deletedConversations.filter(id => id !== conversationId)
    schema.assistants[cacheKey].lastUpdated = Date.now()
    save(schema)
  }
}

export const deleteConversationFromCache = (userId: string | undefined, assistantId: string, conversationId: string) => {
  const cacheKey = buildCacheKey(userId, assistantId)
  const schema = load()
  const assistant = schema.assistants[cacheKey]
  if (!assistant) return
  assistant.conversations = assistant.conversations.filter(c => c.id !== conversationId)
  delete assistant.messages[conversationId]
  assistant.lastUpdated = Date.now()
  save(schema)
}

export const clearUserCache = (userId: string | undefined) => {
  if (!userId) return
  const schema = load()
  const userPrefix = `${userId}_`
  Object.keys(schema.assistants).forEach(key => {
    if (key.startsWith(userPrefix)) {
      delete schema.assistants[key]
    }
  })
  save(schema)
}
