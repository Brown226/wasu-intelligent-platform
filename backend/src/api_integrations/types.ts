export interface ConnectorParams {
  platform: string
  apiKey: string
  baseUrl?: string
  userIdentifier?: string
  chatId?: string
}

export interface Connector {
  chat: (params: ChatRequest) => Promise<ChatResponse>
  getConversationHistory: (conversationId: string, userId: string) => Promise<StandardMessage[]>
  listConversations: (params: ListConversationsParams) => Promise<StandardConversation[]>
  deleteConversation: (conversationId: string, userId: string) => Promise<{ success: boolean }>
  listMessages: (params: ListMessagesParams) => Promise<StandardMessage[]>
}

export interface ChatRequest {
  message: string
  conversationId?: string
  userId: string
  files?: Array<{
    name?: string;
    url?: string;
    type?: string;
    size?: number;
  }>
  context?: Record<string, any>
}

export interface ChatResponse {
  text?: string
  content?: string
  answer?: string
  stream?: NodeJS.ReadableStream
  done?: boolean
  conversationId?: string
  messageId?: string
  conversionErrors?: string[]
}

export interface ListConversationsParams {
  userId: string
  assistantId?: string
  limit?: number
  offset?: number
  last_id?: string
}

export interface ListMessagesParams {
  conversationId: string
  userId: string
  limit?: number
  offset?: number
}

export interface StandardConversation {
  id: string
  title?: string
  createdAt: string
  updatedAt: string
  messageCount?: number
}

export interface StandardMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  status?: string
  attachments?: Array<{
    id: string
    type: string
    url: string
  }>
  metadata?: Record<string, any>
}

// MaxKB specific types
export interface Conversation {
  id: string
  name: string
  create_time: number
  update_time: number
  abstract?: string
  app_id?: string
}

export interface ConversationListRequest {
  app_id?: string
  page: number
  page_size: number
}

export interface MaxKBMessage {
  id: string
  content: string
  chat_id: string
  message_type: 'ai' | 'human'
  create_time: number
  vote_status?: number
  problem_text?: string
  message_tokens?: number
  answer_tokens?: number
  paragraph_list?: any[]
}