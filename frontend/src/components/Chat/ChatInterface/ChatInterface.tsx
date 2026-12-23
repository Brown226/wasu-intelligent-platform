/**
 * @file ChatInterface.tsx
 * @description 聊天界面主组件，整合侧边栏、消息区域和输入区域
 * 
 * @component ChatInterface
 * @purpose 提供完整的聊天界面，包括对话列表、消息展示和消息输入功能
 * 
 * @features
 * - 对话管理：创建、切换和删除对话
 * - 消息展示：显示用户和AI助手的对话内容
 * - 消息发送：处理用户输入并发送到AI助手
 * - 缓存机制：本地缓存对话和消息，提高性能
 * - 状态管理：使用Redux管理聊天状态
 * - 响应式布局：适应不同屏幕尺寸的布局设计
 * - 实时更新：实时显示AI助手的回复状态
 * 
 * @dependencies
 * - React Hooks: useEffect, useCallback
 * - Redux: useDispatch, useSelector用于状态管理
 * - services/chatCache: 对话和消息缓存服务
 * - styled-components: CSS-in-JS样式库
 * - services/assistantService: AI助手服务
 * - services/conversationService: 对话管理服务
 * - utils/postMessage: 消息发送工具
 * - store/Chat/chatSlice: 聊天状态管理
 * - components/Chat/Sidebar/Sidebar: 侧边栏组件
 * 
 * @usage
 * ```tsx
 * <ChatInterface />
 * ```
 * 
 * @notes
 * - 该组件是聊天功能的核心，协调各个子组件的交互
 * - 使用本地缓存提高性能，减少不必要的API调用
 * - 支持多种AI助手平台的切换
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useEffect, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getCachedConversations, setCachedConversations, getCachedMessages, setCachedMessages } from '../../../services/chatCache'
import styled from 'styled-components';
import { Message } from '../types'
import { setPlatformConfig, setCurrentAssistant, setConversations, setCurrentConversation, clearChat, setMessages, setLoading, setPlatform } from '../../../store/Chat/chatSlice'
import assistantService from '../../../services/assistantService'
import { listConversations, listMessages } from '../../../services/conversationService'
import { postMessageAPI } from '../../../utils/postMessage'
import Sidebar from '../Sidebar/Sidebar'
import MessageArea from '../MainChat/MessageArea'
import InputArea from '../MainChat/InputArea'
import ChatSettingsModal from './ChatSettingsModal'

// 辅助函数：格式化消息列表
const formatMessages = (messages: any[]): Message[] => {
  if (!Array.isArray(messages)) return [];
  
  let formattedMessages: Message[] = [];
  
  messages.forEach((m: any) => {
    // 检查是否是问答对结构（每条记录包含问题和回答）
    if (m.message_content && m.response_content) {
      // 创建用户消息
      const userMessage: Message = {
        id: `${m.id}-user`,
        type: 'user',
        content: m.message_content,
        timestamp: new Date(m.created_at),
        status: 'sent',
        attachments: []
      };
      
      // 创建AI消息
      const assistantMessage: Message = {
        id: `${m.id}-assistant`,
        type: 'assistant',
        content: m.response_content,
        timestamp: new Date(m.created_at),
        status: 'sent',
        attachments: []
      };
      
      // 将两条消息都添加到列表中
      formattedMessages.push(userMessage, assistantMessage);
    }
    // 检查是否是单条消息结构
    else if (m.content || m.message_content || m.response_content) {
      // 确定消息类型
      let messageType: 'user' | 'assistant' = 'assistant';
      
      if (m.type === 'user' || m.role === 'user') {
        messageType = 'user';
      } else if (m.type === 'assistant' || m.role === 'assistant') {
        messageType = 'assistant';
      } else if (m.message_content) {
        // 如果只有message_content，可能是用户消息
        messageType = 'user';
      } else if (m.response_content) {
        // 如果只有response_content，可能是AI消息
        messageType = 'assistant';
      }
      
      // 创建单条消息
      formattedMessages.push({
        id: m.id,
        type: messageType,
        content: m.content || m.message_content || m.response_content || '',
        timestamp: new Date(m.created_at || m.timestamp || Date.now()),
        status: 'sent',
        attachments: []
      });
    }
  });
  
  // 按时间排序消息，时间相同则保证用户在上、助手在下
  formattedMessages.sort((a, b) => {
    const ta = a.timestamp.getTime();
    const tb = b.timestamp.getTime();
    if (ta !== tb) return ta - tb;
    if (a.type !== b.type) {
      return a.type === 'user' ? -1 : 1;
    }
    // 进一步保证稳定性
    return String(a.id).localeCompare(String(b.id));
  });
  
  return formattedMessages;
};

const ChatContainer = styled.div`
  display: flex;
  height: 100%;
  background-color: #fff;
  position: relative;
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  position: relative;
  background-color: #fff;
`;

const ChatHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end; /* 只保留右侧按钮 */
  padding: 12px 24px;
  /* border-bottom: 1px solid #f0f0f0;  DeepSeek 头部很干净 */
  background: transparent;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
`;

const HeaderActions = styled.div`
  display: flex;
  gap: 12px;
`;

const ActionButton = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;

  &:hover {
    background: rgba(0,0,0,0.05);
    color: #333;
  }
`;

interface ChatInterfaceProps {
  className?: string;
  style?: React.CSSProperties;
  onMessageSent?: () => void;
  onConversationChange?: (conversationId: string) => void;
  assistantId?: string;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  className,
  style,
  onMessageSent,
  onConversationChange,
  assistantId
}) => {
  const dispatch = useDispatch();
  const currentConversation = useSelector((state: any) => state.chat.currentConversation);
  const conversations = useSelector((state: any) => state.chat.conversations);
  const messagesMap = useSelector((state: any) => state.chat.messages);
  const [openSettings, setOpenSettings] = React.useState(false)

  useEffect(() => {
    if (assistantId && typeof assistantId === 'string' && assistantId.trim()) {
      let cancelled = false
      // Store assistantId in Redux so other components (InputArea, Sidebar) can use it
      dispatch(setPlatformConfig({ assistantId }));
      
      // Load assistant info and history
      const loadAssistantInfoAndHistory = async () => {
        try {
          // Load assistant information
          const assistantInfo = await assistantService.getSecondaryAssistantById(assistantId);
          if (cancelled) return
          
          // Store assistant info in Redux
          dispatch(setCurrentAssistant({
            name: assistantInfo.name,
            platform: assistantInfo.platform || 'AI对话平台'
          }));
          dispatch(setPlatform(assistantInfo.platform || 'dify'));
          dispatch(setPlatformConfig({
            assistantId,
            platform: assistantInfo.platform || 'dify',
            baseUrl: assistantInfo.api_url,
            userIdentifier: assistantInfo.user_identifier,
          }));
          
          // 先清除旧的会话和消息，保留当前助手信息
          dispatch(setConversations([]));
          dispatch(setCurrentConversation(null));
          
          // Load history
          const cached = getCachedConversations(assistantId)
          if (cached && cached.length) {
            const formattedCached = cached.map((c: any) => ({
              id: String(c.id),
              title: String(c.title || '新对话'),
              messageCount: Number(c.messageCount || 0),
              createdAt: new Date(c.createdAt),
              updatedAt: new Date(c.updatedAt),
              lastMessage: c.lastMessage,
            }))
            dispatch(setConversations(formattedCached))
          }

          // 只有当API返回的会话列表非空时，才使用API返回的会话覆盖现有会话
          // 否则保留当前会话列表
          const conversations = await listConversations({ assistant_id: assistantId });
          if (cancelled) return
          if (conversations && conversations.length > 0) {
            const formatted = conversations.map((c: any) => ({
              id: String(c.id || c.conversation_id || ('conv-' + Date.now())),
              title: String(c.title || '新对话'),
              messageCount: Number(c.message_count || 0),
              createdAt: new Date(c.created_at || Date.now()),
              updatedAt: new Date(c.updated_at || c.created_at || Date.now()),
              lastMessage: undefined,
            }))
            dispatch(setConversations(formatted));
            setCachedConversations(assistantId, formatted.map(c => ({
              id: c.id,
              title: c.title,
              messageCount: c.messageCount,
              createdAt: c.createdAt.toISOString(),
              updatedAt: c.updatedAt.toISOString(),
              lastMessage: c.lastMessage
            })));
          }
        } catch (error) {
          // 错误日志已禁用，避免产生过多日志
          // console.error('Failed to load assistant info or conversations:', error);
          // 只清除会话，但保留助手信息
          dispatch(setCurrentConversation(null));
          // 不清除当前助手信息，避免显示"未选择助手"
        } finally {
          // dispatch(setLoading(false));
        }
      };
      loadAssistantInfoAndHistory();
      return () => {
        cancelled = true
      }
    } else {
      // 如果没有有效的assistantId，清除当前会话和助手信息
      dispatch(setCurrentConversation(null));
      dispatch(setCurrentAssistant({ name: '未选择助手', platform: 'AI对话平台' }));
    }
  }, [assistantId, dispatch]);

  // Load messages when currentConversation changes
  useEffect(() => {
    if (assistantId && typeof assistantId === 'string' && assistantId.trim() && 
        currentConversation?.id && !currentConversation.id.startsWith('conv-')) {
      let cancelled = false
      const loadMessages = async () => {
        try {
          dispatch(setLoading(true));
          const cachedMsgs = getCachedMessages(assistantId, currentConversation.id)
          if (cachedMsgs && cachedMsgs.length) {
            const formattedCached: Message[] = cachedMsgs.map(m => ({
              id: m.id,
              type: m.type,
              content: m.content,
              timestamp: new Date(m.timestamp),
              status: m.status,
              attachments: m.attachments || []
            }))
            dispatch(setMessages({ conversationId: currentConversation.id, messages: formattedCached }))
          }

          const messages = await listMessages({ 
            assistant_id: assistantId,
            conversation_id: currentConversation.id 
          });
          if (cancelled) return
          
          // 使用辅助函数格式化消息
          const formattedMessages: Message[] = formatMessages(messages);
          
          dispatch(setMessages({ conversationId: currentConversation.id, messages: formattedMessages }));
          setCachedMessages(assistantId, currentConversation.id, formattedMessages.map(m => ({
            id: m.id,
            type: m.type,
            content: m.content,
            timestamp: m.timestamp.toISOString(),
            status: m.status,
            attachments: m.attachments || []
          })))
        } catch (error) {
          // 错误日志已禁用，避免产生过多日志
          // console.error('Failed to load messages:', error);
          // 清除当前消息，避免显示错误内容
          dispatch(setMessages({ conversationId: currentConversation.id, messages: [] }));
        } finally {
          dispatch(setLoading(false));
        }
      };
      loadMessages();
      return () => {
        cancelled = true
      }
    }
  }, [assistantId, currentConversation?.id, dispatch]);

  // Persist conversations to cache whenever they change for the current assistant
  useEffect(() => {
    if (!assistantId || !assistantId.trim()) return
    if (!Array.isArray(conversations)) return

    const payload = conversations.map((c: any) => ({
      id: String(c.id),
      title: String(c.title || '新对话'),
      messageCount: Number(c.messageCount || 0),
      createdAt: (c.createdAt instanceof Date ? c.createdAt : new Date(c.createdAt || Date.now())).toISOString(),
      updatedAt: (c.updatedAt instanceof Date ? c.updatedAt : new Date(c.updatedAt || c.createdAt || Date.now())).toISOString(),
      lastMessage: c.lastMessage
        ? {
            ...c.lastMessage,
            timestamp: c.lastMessage.timestamp instanceof Date
              ? c.lastMessage.timestamp.toISOString()
              : new Date(c.lastMessage.timestamp || Date.now()).toISOString()
          }
        : undefined,
    }))

    setCachedConversations(assistantId, payload)
  }, [assistantId, conversations])

  // Persist current conversation messages for the assistant
  useEffect(() => {
    if (!assistantId || !assistantId.trim()) return
    if (!currentConversation?.id) return
    const assistantMessages = messagesMap?.[assistantId]
    if (!assistantMessages) return
    const convMessages = assistantMessages[currentConversation.id]
    if (!Array.isArray(convMessages) || convMessages.length === 0) return

    const formatted = convMessages.map((m: Message) => ({
      id: m.id,
      type: m.type,
      content: m.content,
      timestamp: m.timestamp instanceof Date ? m.timestamp.toISOString() : new Date(m.timestamp || Date.now()).toISOString(),
      status: m.status,
      attachments: m.attachments || []
    }))
    setCachedMessages(assistantId, currentConversation.id, formatted)
  }, [assistantId, currentConversation?.id, messagesMap])

  // Setup PostMessage API listeners
  useEffect(() => {
    const unsubscribe = postMessageAPI.on('CHAT_INITIALIZED', (data) => {
      // 控制台日志已禁用，避免产生过多日志
      // console.log('Chat initialized from parent:', data);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleMessageSent = useCallback(() => {
    onMessageSent?.();
    // 强制刷新消息列表
    if (currentConversation?.id) {
      dispatch(setCurrentConversation({...currentConversation}))
    }
  }, [onMessageSent, currentConversation, dispatch]);

  const handleConversationChange = useCallback((conversationId: string) => {
    onConversationChange?.(conversationId);
  }, [onConversationChange]);

  return (
    <ChatContainer className={className} style={style}>
      <Sidebar />
      <MainContent>
        <ChatHeader>
          <HeaderActions>
            <ActionButton title="清空对话" onClick={() => { dispatch(clearChat()) }}>
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M19 4h-3.5l-1-1h-5l-1 1H5v2h14M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12Z"/>
              </svg>
            </ActionButton>
          </HeaderActions>
        </ChatHeader>
        
        <MessageArea />
        <InputArea onSend={handleMessageSent} />
      </MainContent>
      <ChatSettingsModal open={openSettings} onClose={() => setOpenSettings(false)} />
    </ChatContainer>
  );
};

export default ChatInterface;
