import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { Message } from '../../components/Chat/types'

export interface ConversationState {
  id: string
  title: string
  lastMessage?: Message
  messageCount: number
  createdAt: Date
  updatedAt: Date
  isPinned?: boolean
}

export interface ChatSliceState {
  platform: string
  platformConfig: Record<string, any> & {
    assistantId?: string
  }
  currentAssistant?: {
    name: string
    platform: string
  }
  // 按助手ID存储会话，避免切换助手时数据混乱
  conversations: Record<string, ConversationState[]>
  currentConversation: ConversationState | null
  messages: Record<string, Record<string, Message[]>>
  inputValue: string
  attachments: Array<{ name: string; content: string; type: string }>
  isLoading: boolean
  searchQuery: string
  error: string | null
}

const initialState: ChatSliceState = {
  platform: '',
  platformConfig: {},
  currentAssistant: undefined,
  conversations: {},
  currentConversation: null,
  messages: {},
  inputValue: '',
  attachments: [],
  isLoading: false,
  searchQuery: '',
  error: null
}

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setPlatform(state, action: PayloadAction<string>) {
      state.platform = action.payload
    },
    setPlatformConfig(state, action: PayloadAction<Record<string, any>>) {
      state.platformConfig = {
        ...state.platformConfig,
        ...action.payload
      }
    },
    setAssistantId(state, action: PayloadAction<string>) {
      // 切换助手时，清除当前会话
      state.platformConfig = {
        ...state.platformConfig,
        assistantId: action.payload
      }
      state.currentConversation = null
    },
    setCurrentAssistant(state, action: PayloadAction<{ name: string; platform: string }>) {
      state.currentAssistant = action.payload
    },
    setConversations(state, action: PayloadAction<{ assistantId: string; conversations: ConversationState[] }>) {
      const { assistantId, conversations } = action.payload
      state.conversations[assistantId] = conversations
    },
    addConversation(state, action: PayloadAction<ConversationState>) {
      const assistantId = state.platformConfig?.assistantId || 'default'
      if (!state.conversations[assistantId]) {
        state.conversations[assistantId] = []
      }
      state.conversations[assistantId].unshift(action.payload)
      state.currentConversation = action.payload
    },
    updateConversation(state, action: PayloadAction<{ id: string; updates: Partial<ConversationState> }>) {
      const assistantId = state.platformConfig?.assistantId || 'default'
      const conversations = state.conversations[assistantId]
      if (conversations) {
        const idx = conversations.findIndex(c => c.id === action.payload.id)
        if (idx !== -1) {
          conversations[idx] = {
            ...conversations[idx],
            ...action.payload.updates,
            updatedAt: action.payload.updates.updatedAt || new Date()
          }
        }
      }
      if (state.currentConversation?.id === action.payload.id) {
        state.currentConversation = {
          ...state.currentConversation,
          ...action.payload.updates
        }
      }
    },
    deleteConversation(state, action: PayloadAction<string>) {
      const assistantId = state.platformConfig?.assistantId || 'default'
      const conversations = state.conversations[assistantId]
      if (conversations) {
        state.conversations[assistantId] = conversations.filter(c => c.id !== action.payload)
      }
      if (state.currentConversation?.id === action.payload) {
        state.currentConversation = null
      }
      Object.keys(state.messages).forEach(assistantId => {
        delete state.messages[assistantId]?.[action.payload]
      })
    },
    setCurrentConversation(state, action: PayloadAction<ConversationState | null>) {
      state.currentConversation = action.payload
    },
    updateConversationId(state, action: PayloadAction<{ oldId: string; newId: string }>) {
      const assistantId = state.platformConfig?.assistantId || 'default'
      const conversations = state.conversations[assistantId]
      if (conversations) {
        const index = conversations.findIndex(c => c.id === action.payload.oldId)
        if (index !== -1) {
          conversations[index].id = action.payload.newId
        }
      }
      if (state.currentConversation?.id === action.payload.oldId) {
        state.currentConversation.id = action.payload.newId
      }
      if (state.messages[assistantId]?.[action.payload.oldId]) {
        const messages = state.messages[assistantId][action.payload.oldId]
        delete state.messages[assistantId][action.payload.oldId]
        state.messages[assistantId][action.payload.newId] = messages
      }
    },
    setMessages(state, action: PayloadAction<{ conversationId: string; messages: Message[]; clearAll?: boolean }>) {
      const assistantId = state.platformConfig?.assistantId || 'default'
      
      // 如果clearAll为true，清除当前助手的所有消息
      if (action.payload.clearAll) {
        state.messages[assistantId] = {}
      } else {
        // 否则，只设置指定会话的消息
        if (!state.messages[assistantId]) {
          state.messages[assistantId] = {}
        }
        state.messages[assistantId][action.payload.conversationId] = action.payload.messages
      }
    },
    addMessage(state, action: PayloadAction<{ conversationId: string; message: Message }>) {
      const assistantId = state.platformConfig?.assistantId || 'default'
      if (!state.messages[assistantId]) {
        state.messages[assistantId] = {}
      }
      const list = state.messages[assistantId][action.payload.conversationId] || []
      state.messages[assistantId][action.payload.conversationId] = [...list, action.payload.message]
    },
    updateMessage(state, action: PayloadAction<{ conversationId: string; messageId: string; updates: Partial<Message> }>) {
      const assistantId = state.platformConfig?.assistantId || 'default'
      const convMessages = state.messages[assistantId]?.[action.payload.conversationId]
      if (convMessages) {
        const idx = convMessages.findIndex(m => m.id === action.payload.messageId)
        if (idx !== -1) {
          convMessages[idx] = { ...convMessages[idx], ...action.payload.updates }
        }
      }
    },
    deleteMessagesAfter(state, action: PayloadAction<{ conversationId: string; messageId: string }>) {
      const assistantId = state.platformConfig?.assistantId || 'default'
      const convMessages = state.messages[assistantId]?.[action.payload.conversationId]
      if (convMessages) {
        const idx = convMessages.findIndex(m => m.id === action.payload.messageId)
        if (idx !== -1) {
          state.messages[assistantId][action.payload.conversationId] = convMessages.slice(0, idx + 1)
        }
      }
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload
    },
    setInputValue(state, action: PayloadAction<string>) {
      state.inputValue = action.payload
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload
    },
    clearChat(state) {
      const assistantId = state.platformConfig?.assistantId || 'default'
      state.conversations[assistantId] = []
      state.currentConversation = null
      state.messages[assistantId] = {}
      state.inputValue = ''
      state.attachments = []
    },
    resetAllChat(state) {
      state.conversations = {}
      state.currentConversation = null
      state.messages = {}
      state.inputValue = ''
      state.attachments = []
      state.isLoading = false
      state.searchQuery = ''
      state.error = null
    }
  }
})

export const {
  setPlatform,
  setPlatformConfig,
  setAssistantId,
  setCurrentAssistant,
  setConversations,
  addConversation,
  updateConversation,
  updateConversationId,
  deleteConversation,
  setCurrentConversation,
  setMessages,
  addMessage,
  updateMessage,
  deleteMessagesAfter,
  setLoading,
  setSearchQuery,
  setInputValue,
  setError,
  clearChat,
  resetAllChat
} = chatSlice.actions

export default chatSlice.reducer
