/**
 * Chat-specific shared types to avoid circular imports
 */

export interface ChatMessage {
  id: string
  type: 'user' | 'assistant'
  content: string
  timestamp: Date
  status: 'sending' | 'sent' | 'error'
  attachments?: Array<{
    id: string
    name: string
    type: string
    size?: number
    url?: string
  }>
}

export interface ChatConversation {
  id: string
  title: string
  messageCount: number
  createdAt: Date
  updatedAt: Date
  lastMessage?: ChatMessage | null
  isPinned?: boolean
}
