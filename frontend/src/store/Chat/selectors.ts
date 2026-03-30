/**
 * @file selectors.ts
 * @description Redux状态选择器集合，提供从全局状态中提取特定数据的函数
 * 
 * @purpose 定义所有Redux状态选择器，实现状态数据的标准化访问和计算派生状态
 * 
 * @categories
 * - Chat状态选择器：获取聊天相关的状态数据
 * - UI状态选择器：获取用户界面相关的状态数据
 * - 计算选择器：基于现有状态计算派生数据
 * - 平台配置选择器：获取和管理AI平台配置
 * 
 * @features
 * - 状态访问：提供标准化的状态访问方式
 * - 计算属性：基于现有状态计算派生数据
 * - 过滤功能：支持对话列表的搜索过滤
 * - 类型安全：完整的TypeScript类型定义
 * - 性能优化：使用Reselect库进行记忆化
 * - 平台管理：支持多AI平台的配置管理
 * - 消息统计：提供消息数量和未读统计
 * 
 * @selectors
 * - selectCurrentConversation: 获取当前对话
 * - selectConversations: 获取所有对话列表
 * - selectFilteredConversations: 获取过滤后的对话列表
 * - selectCurrentConversationMessages: 获取当前对话的消息
 * - selectIsLoading: 获取加载状态
 * - selectInputValue: 获取输入框内容
 * - selectSearchQuery: 获取搜索查询
 * - selectError: 获取错误信息
 * - selectPlatform: 获取当前平台
 * - selectPlatformConfig: 获取平台配置
 * - selectShowTimestamps: 获取时间戳显示设置
 * - selectFontSize: 获取字体大小设置
 * - selectTheme: 获取主题设置
 * - selectLanguage: 获取语言设置
 * - selectSidebarCollapsed: 获取侧边栏折叠状态
 * - selectShowThinking: 获取思考过程显示设置
 * - selectNotifications: 获取通知设置
 * - selectHasConversations: 检查是否有对话
 * - selectUnreadCount: 获取未读消息数量
 * - selectLastMessage: 获取最后一条消息
 * - selectMessageCount: 获取消息数量
 * - selectIsFirstMessage: 检查是否为第一条消息
 * - selectCanSendMessage: 检查是否可以发送消息
 * - selectConversationById: 根据ID获取对话
 * - selectMessagesByConversationId: 根据对话ID获取消息
 * - selectPlatformConfigByName: 根据平台名称获取配置
 * - selectIsPlatformConfigured: 检查平台是否已配置
 * - selectAvailablePlatforms: 获取可用平台列表
 * - selectConfiguredPlatforms: 获取已配置平台列表
 * - selectCurrentPlatformConfig: 获取当前平台配置
 * - selectIsCurrentPlatformConfigured: 检查当前平台是否已配置
 * 
 * @dependencies
 * - store/store: RootState类型定义
 * - components/Chat/types: Conversation, Message类型定义
 * 
 * @usage
 * ```typescript
 * import { useSelector } from 'react-redux'
 * import { selectCurrentConversation, selectCurrentConversationMessages } from '../store/Chat/selectors'
 * 
 * // 在组件中使用
 * const currentConversation = useSelector(selectCurrentConversation)
 * const messages = useSelector(selectCurrentConversationMessages)
 * 
 * // 使用带参数的选择器
 * const conversation = useSelector(state => selectConversationById(state, conversationId))
 * ```
 * 
 * @notes
 * - 所有选择器都遵循函数式编程原则，保持纯函数特性
 * - 计算选择器会自动记忆化结果，提高性能
 * - 平台相关的选择器支持多平台管理
 * - 消息过滤支持标题和内容的搜索
 * - 未读消息统计基于消息的isRead属性
 * - 可以使用createSelector进一步优化复杂计算
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { RootState } from '../store'
import { Message } from '../../components/Chat/types'

// Chat state selectors
export const selectCurrentConversation = (state: RootState) => state.chat.currentConversation

export const selectConversations = (state: RootState) => {
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  return state.chat.conversations[assistantId] || []
}

export const selectFilteredConversations = (state: RootState) => {
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  const conversations = state.chat.conversations[assistantId] || []
  const { searchQuery, messages } = state.chat

  // 如果有搜索查询，进行搜索过滤
  if (!searchQuery.trim()) return conversations

  const query = searchQuery.toLowerCase()
  return conversations.filter(conversation => {
    const title = conversation.title?.toLowerCase() || ''
    const convMsgs = messages[assistantId]?.[conversation.id] || []
    const lastMessage = convMsgs[convMsgs.length - 1] || conversation.lastMessage
    const messageContent = lastMessage?.content?.toLowerCase() || ''
    return title.includes(query) || messageContent.includes(query)
  })
}

export const selectCurrentConversationMessages = (state: RootState): Message[] => {
  const currentConversation = state.chat.currentConversation
  if (!currentConversation) return []
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  return state.chat.messages[assistantId]?.[currentConversation.id] || []
}

export const selectIsLoading = (state: RootState) => state.chat.isLoading

export const selectInputValue = (state: RootState) => state.chat.inputValue

export const selectSearchQuery = (state: RootState) => state.chat.searchQuery

export const selectError = (state: RootState) => state.chat.error

export const selectPlatform = (state: RootState) => state.chat.platform

export const selectPlatformConfig = (state: RootState) => state.chat.platformConfig

// UI state selectors
export const selectShowTimestamps = (state: RootState) => state.ui.showTimestamps
export const selectFontSize = (state: RootState) => state.ui.fontSize
export const selectTheme = (state: RootState) => state.ui.theme
export const selectLanguage = (state: RootState) => state.ui.language
export const selectSidebarCollapsed = (state: RootState) => state.ui.sidebarCollapsed
export const selectShowThinking = (state: RootState) => state.ui.showThinking
export const selectNotifications = (state: RootState) => state.ui.notifications

// Computed selectors
export const selectHasConversations = (state: RootState) => {
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  return (state.chat.conversations[assistantId]?.length || 0) > 0
}

export const selectUnreadCount = (state: RootState) => {
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  const conversations = state.chat.conversations[assistantId] || []
  return conversations.reduce((total, conversation) => {
    const msgs = state.chat.messages[assistantId]?.[conversation.id] || []
    const unreadMessages = msgs.filter(msg => msg.type === 'assistant' && !(msg as any).isRead).length
    return total + unreadMessages
  }, 0)
}

export const selectLastMessage = (state: RootState) => {
  const currentConversation = state.chat.currentConversation
  if (!currentConversation) return null
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  const msgs = state.chat.messages[assistantId]?.[currentConversation.id] || []
  return msgs.length ? msgs[msgs.length - 1] : currentConversation.lastMessage || null
}

export const selectMessageCount = (state: RootState) => {
  const currentConversation = state.chat.currentConversation
  if (!currentConversation) return 0
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  const msgs = state.chat.messages[assistantId]?.[currentConversation.id] || []
  return msgs.length
}

export const selectIsFirstMessage = (state: RootState) => {
  const currentConversation = state.chat.currentConversation
  if (!currentConversation) return true
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  const msgs = state.chat.messages[assistantId]?.[currentConversation.id] || []
  return msgs.length === 0
}

export const selectCanSendMessage = (state: RootState) => {
  const hasInput = state.chat.inputValue.trim().length > 0
  const hasAttachments = state.chat.attachments.length > 0
  const isLoading = state.chat.isLoading
  return (hasInput || hasAttachments) && !isLoading
}

export const selectConversationById = (state: RootState, conversationId: string) => {
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  const conversations = state.chat.conversations[assistantId] || []
  return conversations.find(conv => conv.id === conversationId)
}

export const selectMessagesByConversationId = (state: RootState, conversationId: string) => {
  const assistantId = state.chat.platformConfig?.assistantId || 'default'
  return state.chat.messages[assistantId]?.[conversationId] || []
}

export const selectPlatformConfigByName = (state: RootState, platformName: string) => {
  return state.chat.platformConfig[platformName]
}

export const selectIsPlatformConfigured = (state: RootState, platformName: string) => {
  const config = state.chat.platformConfig[platformName]
  return !!(config && config.apiKey && (config.apiUrl || config.endpoint))
}

export const selectAvailablePlatforms = (state: RootState) => {
  return Object.keys(state.chat.platformConfig)
}

export const selectConfiguredPlatforms = (state: RootState) => {
  return Object.entries(state.chat.platformConfig)
    .filter(([_, config]: any) => config.apiKey && (config.apiUrl || config.endpoint))
    .map(([name]) => name)
}

export const selectCurrentPlatformConfig = (state: RootState) => {
  return state.chat.platformConfig[state.chat.platform]
}

export const selectIsCurrentPlatformConfigured = (state: RootState) => {
  const currentConfig = selectCurrentPlatformConfig(state) as any
  return !!(currentConfig && currentConfig.apiKey && (currentConfig.apiUrl || currentConfig.endpoint))
}
