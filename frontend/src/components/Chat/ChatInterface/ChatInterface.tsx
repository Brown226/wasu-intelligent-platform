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

import React, { useEffect, useCallback, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getCachedConversations, setCachedConversations, getCachedMessages, setCachedMessages, getDeletedConversations, clearUserCache } from '../../../services/chatCache'
import styled from 'styled-components';
import { Message } from '../types'
import { setPlatformConfig, setCurrentAssistant, setConversations, setCurrentConversation, clearChat, setMessages, setLoading, setPlatform, addConversation, setAssistantId, resetAllChat } from '../../../store/Chat/chatSlice'
import assistantService from '../../../services/assistantService'
import { listConversations, listMessages } from '../../../services/conversationService'
import { postMessageAPI } from '../../../utils/postMessage'
import { useAuth } from '../../../contexts/AuthContext'
import Sidebar from '../Sidebar/Sidebar'
import MessageArea from '../MainChat/MessageArea'
import InputArea from '../MainChat/InputArea'
import ChatSettingsModal from './ChatSettingsModal'
import { parseThinkingContent } from '../../../utils/thinkingParser'

// 辅助函数：格式化消息列表 - 优化版
const formatMessages = (messages: any[]): Message[] => {
  // 快速返回空数组
  if (!Array.isArray(messages) || messages.length === 0) return [];
  
  // 预分配数组空间，减少内存分配
  const formattedMessages: Message[] = new Array(messages.length * 2); // 最大可能的消息数量
  let messageIndex = 0;
  
  // 缓存日期对象，避免重复创建
  const dateCache = new Map<string, Date>();
  // 用于跟踪已使用的ID，确保唯一性
  const usedIds = new Set<string>();
  
  // 快速获取日期对象
  const getDate = (dateStr: string | undefined): Date => {
    if (!dateStr) return new Date();
    if (dateCache.has(dateStr)) {
      return dateCache.get(dateStr)!;
    }
    const date = new Date(dateStr);
    dateCache.set(dateStr, date);
    return date;
  };
  
  // 生成唯一的消息 ID（确定性生成，避免重复）
  const getUniqueMessageId = (baseId: string, type: 'user' | 'assistant', timestamp?: string): string => {
    // 使用基础 ID、类型和时间戳生成确定性 ID
    // 如果没有基础 ID，才使用时间戳和随机数
    if (baseId && baseId !== 'undefined' && baseId !== 'null') {
      return `${baseId}-${type}`;
    }
    // 只有在没有基础 ID 时才使用时间戳
    return `msg-${type}-${timestamp || Date.now()}`;
  };
  
  // 遍历消息，减少类型检查
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    
    // 跳过无效消息
    if (!m) continue;
    
    // 检查是否是问答对结构（每条记录包含问题和回答）
    if (m.message_content && m.response_content) {
      // 生成唯一的用户消息ID
      const userMsgId = getUniqueMessageId(String(m.id), 'user');
      const assistantMsgId = getUniqueMessageId(String(m.id), 'assistant');
      
      // 快速创建用户消息
      formattedMessages[messageIndex++] = {
        id: userMsgId,
        type: 'user',
        content: m.message_content,
        timestamp: getDate(m.created_at),
        status: 'sent',
        attachments: []
      };
      
      // 快速创建AI消息，自动解析思考内容
      const aiContent = m.response_content;
      const { thinking, content } = parseThinkingContent(aiContent);
      
      formattedMessages[messageIndex++] = {
        id: assistantMsgId,
        type: 'assistant',
        content: content,
        timestamp: getDate(m.created_at),
        status: 'sent',
        attachments: [],
        metadata: thinking ? {
          thinking: [thinking]
        } : undefined
      };
    }
    // 检查是否是单条消息结构
    else if (m.content || m.message_content || m.response_content) {
      // 快速确定消息类型
      const isUser = m.type === 'user' || m.role === 'user' || (m.message_content && !m.response_content);
      const messageType: 'user' | 'assistant' = isUser ? 'user' : 'assistant';
      
      const content = m.content || m.message_content || m.response_content || '';
      
      // 生成唯一的消息ID
      const msgId = getUniqueMessageId(String(m.id), messageType);
      
      // 如果是AI消息，自动解析思考内容
      if (messageType === 'assistant') {
        const { thinking, content: finalContent } = parseThinkingContent(content);
        
        formattedMessages[messageIndex++] = {
          id: msgId,
          type: messageType,
          content: finalContent,
          timestamp: getDate(m.created_at || m.timestamp),
          status: 'sent',
          attachments: [],
          metadata: thinking ? {
            thinking: [thinking]
          } : undefined
        };
      } else {
        // 快速创建用户消息
        formattedMessages[messageIndex++] = {
          id: msgId,
          type: messageType,
          content: content,
          timestamp: getDate(m.created_at || m.timestamp),
          status: 'sent',
          attachments: []
        };
      }
    }
  }
  
  // 裁剪数组到实际长度
  const actualMessages = formattedMessages.slice(0, messageIndex);
  
  // 优化排序逻辑，只在需要时排序
  if (actualMessages.length <= 1) return actualMessages;
  
  // 优化排序算法，保持正确的问答顺序
  actualMessages.sort((a, b) => {
    const ta = a.timestamp.getTime();
    const tb = b.timestamp.getTime();
    const timeDiff = ta - tb;
    
    // 主要按时间排序（允许1秒内的时间差异，保持原始问答顺序）
    if (Math.abs(timeDiff) > 1000) return timeDiff;
    
    // 对于时间相近的消息（1秒内），保持原始顺序
    // 不强制用户消息在前，这样可以保持天然的问答顺序
    // 例如：用户消息1 -> 助手消息1 -> 用户消息2 -> 助手消息2
    return 0;
  });
  
  return actualMessages;
};

const ChatContainer = styled.div`
  display: flex;
  flex: 1;
  height: 100%;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e9f2 100%);
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: -50%;
    right: -20%;
    width: 600px;
    height: 600px;
    background: radial-gradient(circle, rgba(102, 126, 234, 0.08) 0%, transparent 70%);
    border-radius: 50%;
    pointer-events: none;
    z-index: 0;
  }

  &::after {
    content: '';
    position: absolute;
    bottom: -30%;
    left: -10%;
    width: 400px;
    height: 400px;
    background: radial-gradient(circle, rgba(118, 75, 162, 0.06) 0%, transparent 70%);
    border-radius: 50%;
    pointer-events: none;
    z-index: 0;
  }
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  position: relative;
  background: transparent;
  z-index: 1;
`;

const ChatHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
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
  assistantId
}) => {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const currentConversation = useSelector((state: any) => state.chat.currentConversation);
  const conversations = useSelector((state: any) => state.chat.conversations);
  const messagesMap = useSelector((state: any) => state.chat.messages);
  const [openSettings, setOpenSettings] = React.useState(false)
  // 分页状态管理，为每个对话维护独立的分页信息
  const [pagination, setPagination] = React.useState<Record<string, {
    currentPage: number;
    totalPages: number;
    hasMore: boolean;
    loadingMore: boolean;
  }>>({})

  // 使用 ref 获取最新的 conversations 状态
  const conversationsRef = useRef(conversations)
  useEffect(() => {
    conversationsRef.current = conversations
  }, [conversations])

  // 用户切换时，清除对话列表和缓存，防止显示旧用户的数据
  useEffect(() => {
    const currentUserId = user?.id
    if (currentUserId) {
      // 重置所有对话状态
      dispatch(resetAllChat())
      // 清除该用户的所有聊天缓存
      clearUserCache(currentUserId)
    }
  }, [user?.id])

  useEffect(() => {
    if (assistantId && typeof assistantId === 'string' && assistantId.trim()) {
      let cancelled = false

      // 立即设置 assistantId，确保 selector 开始从新的 assistantId 读取数据
      // 这会在加载新数据之前阻止显示旧助手的会话
      dispatch(setAssistantId(assistantId));

      // Load assistant info and history

      const loadAssistantInfoAndHistory = async () => {
        try {
          // Load assistant information
          const assistantInfo = await assistantService.getSecondaryAssistantById(assistantId);
          if (cancelled) return

          // 1. 首先立即设置 assistantId（这会清除 currentConversation）
          // 使用单个 action 确保原子性更新
          dispatch(setAssistantId(assistantId));

          // 2. 设置其他平台配置
          dispatch(setPlatform(assistantInfo.platform || ''));
          dispatch(setPlatformConfig({
            platform: assistantInfo.platform || '',
            baseUrl: assistantInfo.api_url,
            userIdentifier: assistantInfo.user_identifier,
          }));

          // 3. 设置助手名称
          dispatch(setCurrentAssistant({
            name: assistantInfo.name,
            platform: assistantInfo.platform || 'AI对话平台'
          }));

          // 4. 立即设置空的会话列表，确保切换后不会显示旧数据
          dispatch(setConversations({ assistantId, conversations: [] }));

          // 5. 立即清除当前助手的所有消息，防止显示旧助手的消息
          dispatch({
            type: 'chat/setMessages',
            payload: {
              conversationId: 'dummy',
              messages: [],
              clearAll: true
            }
          });
          
          // Load history
          const cached = getCachedConversations(user?.id, assistantId)
          if (cached && cached.length) {
            // 获取已删除对话ID列表
            const deletedIds = getDeletedConversations(user?.id, assistantId);
            
            // 过滤掉已删除的对话
            const filteredCached = cached.filter((c: any) => {
              const conversationId = String(c.id);
              return !deletedIds.includes(conversationId);
            });
            
            const formattedCached = filteredCached.map((c: any) => ({
              id: String(c.id),
              title: String(c.title || '新对话'),
              messageCount: Number(c.messageCount || 0),
              createdAt: new Date(c.createdAt),
              updatedAt: new Date(c.updatedAt),
              lastMessage: c.lastMessage,
              isPinned: Boolean(c.isPinned),
            }))
            dispatch(setConversations({ assistantId, conversations: formattedCached }))
          }

          // 只有当API返回的会话列表非空时，才使用API返回的会话与现有会话合并
          // 否则保留当前会话列表
          const conversations = await listConversations({ assistant_id: assistantId, user_id: user?.id });
          if (cancelled) return
          if (conversations && conversations.length > 0) {
            // 获取已删除对话ID列表
            const deletedIds = getDeletedConversations(user?.id, assistantId);
            
            // 过滤掉已删除的对话
            const filteredConversations = conversations.filter((c: any) => {
              const conversationId = String(c.id || c.conversation_id);
              return !deletedIds.includes(conversationId);
            });
            
            // 格式化API返回的对话
            const apiConversations = filteredConversations.map((c: any) => ({
              id: String(c.id || c.conversation_id || crypto.randomUUID()),
              title: String(c.title || '新对话'),
              messageCount: Number(c.message_count || 0),
              createdAt: new Date(c.created_at || Date.now()),
              updatedAt: new Date(c.updated_at || c.created_at || Date.now()),
              lastMessage: undefined,
              isPinned: Boolean(c.isPinned),
            }));
            
            // 获取当前本地对话列表（从 ref 获取最新值）
            // conversationsRef 现在指向嵌套的 conversations 对象，需要获取当前助手的会话
            const currentConversations = (conversationsRef.current as any)?.[assistantId] || [];
            
            // 合并对话列表：保留本地创建的新对话，同时用API数据更新已存在的对话
            const mergedConversations = [...currentConversations];

            // 遍历API返回的对话
            for (const apiConv of apiConversations) {
              const existingIndex = mergedConversations.findIndex(c => c.id === apiConv.id);
              if (existingIndex >= 0) {
                // 如果对话已存在，用API数据更新
                mergedConversations[existingIndex] = apiConv;
              } else {
                // 如果对话不存在，添加到列表
                mergedConversations.push(apiConv);
              }
            }
            
            // 按更新时间排序，最新的对话排在前面
            mergedConversations.sort((a, b) => {
              const timeA = a.updatedAt instanceof Date ? a.updatedAt.getTime() : new Date(a.updatedAt).getTime();
              const timeB = b.updatedAt instanceof Date ? b.updatedAt.getTime() : new Date(b.updatedAt).getTime();
              return timeB - timeA;
            });
            
            dispatch(setConversations({ assistantId, conversations: mergedConversations }));
            setCachedConversations(user?.id, assistantId, mergedConversations.map(c => ({
              id: c.id,
              title: c.title,
              messageCount: c.messageCount,
              createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : new Date(c.createdAt).toISOString(),
              updatedAt: c.updatedAt instanceof Date ? c.updatedAt.toISOString() : new Date(c.updatedAt).toISOString(),
              lastMessage: c.lastMessage,
              isPinned: c.isPinned
            })));
            
            // 如果当前没有选中的对话，或者当前选中的对话不在列表中，则选择第一个对话
            const currentConv = currentConversation;
            const currentConvExists = mergedConversations.some(c => c.id === currentConv?.id);
            if (!currentConv || !currentConvExists) {
              if (mergedConversations.length > 0) {
                dispatch(setCurrentConversation(mergedConversations[0]));
              }
            }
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

  useEffect(() => {
    const handleLogout = () => {
      dispatch(resetAllChat());
      clearUserCache(user?.id);
    };
    window.addEventListener('auth:logout', handleLogout);
    return () => {
      window.removeEventListener('auth:logout', handleLogout);
    };
  }, [dispatch, user?.id]);

  // 加载更多消息的函数
  const loadMoreMessages = async (conversationId: string) => {
    if (!assistantId || !assistantId.trim()) return;
    
    const currentPagination = pagination[conversationId] || {
      currentPage: 1,
      totalPages: 1,
      hasMore: true,
      loadingMore: false
    };
    
    // 如果没有更多消息或正在加载，直接返回
    if (!currentPagination.hasMore || currentPagination.loadingMore) return;
    
    // 更新加载状态
    setPagination(prev => ({
      ...prev,
      [conversationId]: {
        ...currentPagination,
        loadingMore: true
      }
    }));
    
    try {
      const nextPage = currentPagination.currentPage + 1;
      // 从API获取下一页消息
      const messages = await listMessages({ 
        assistant_id: assistantId,
        conversation_id: conversationId,
        userId: user?.id,
        page: nextPage,
        limit: 20 // 每页20条消息
      });
      
      // 如果返回的消息为空，说明没有更多消息了
      if (!messages || messages.length === 0) {
        setPagination(prev => ({
          ...prev,
          [conversationId]: {
            ...currentPagination,
            hasMore: false,
            loadingMore: false
          }
        }));
        return;
      }
      
      // 使用辅助函数格式化消息
      const formattedMessages: Message[] = formatMessages(messages);
      
      // 获取当前消息列表
      const currentMessages = messagesMap?.[assistantId]?.[conversationId] || [];
      
      // 合并消息，使用消息 ID 进行去重（更可靠）
      const messageMap = new Map<string, Message>();
      
      // 辅助函数：生成消息的唯一 key，优先使用消息 ID
      const getMessageKey = (msg: Message): string => {
        // 如果消息 ID 是有效的（不是临时生成的），使用 ID 作为 key
        if (msg.id && !msg.id.startsWith('msg-')) {
          return msg.id;
        }
        // 否则使用内容 + 时间戳作为 key
        return `${msg.type}-${msg.content.substring(0, 100)}-${msg.timestamp.getTime()}`;
      };
      
      // 先添加现有消息
      currentMessages.forEach(msg => {
        messageMap.set(getMessageKey(msg), msg);
      });
      
      // 再添加新获取的消息（会覆盖重复的现有消息）
      formattedMessages.forEach(msg => {
        messageMap.set(getMessageKey(msg), msg);
      });
      
      // 转换为数组并按时间排序
    const mergedMessages = Array.from(messageMap.values()).sort((a, b) => {
      const ta = a.timestamp.getTime();
      const tb = b.timestamp.getTime();
      const timeDiff = ta - tb;
      
      // 主要按时间排序（允许1秒内的时间差异，保持原始问答顺序）
      if (Math.abs(timeDiff) > 1000) return timeDiff;
      
      // 对于时间相近的消息（1秒内），保持原始顺序
      // 不强制用户消息在前，这样可以保持天然的问答顺序
      // 例如：用户消息1 -> 助手消息1 -> 用户消息2 -> 助手消息2
      return 0;
    });
      
      if (mergedMessages.length > currentMessages.length) {
        // 存储到Redux，更新UI
        dispatch(setMessages({ conversationId, messages: mergedMessages }));
        
        // 更新缓存
        setCachedMessages(user?.id, assistantId, conversationId, mergedMessages.map(m => ({
          id: m.id,
          type: m.type,
          content: m.content,
          timestamp: m.timestamp.toISOString(),
          status: m.status,
          attachments: m.attachments || []
        })));
      }
      
      // 更新分页状态
      setPagination(prev => ({
        ...prev,
        [conversationId]: {
          currentPage: nextPage,
          totalPages: Math.ceil(mergedMessages.length / 20),
          hasMore: messages.length >= 20, // 如果返回的消息数量等于每页限制，说明可能还有更多
          loadingMore: false
        }
      }));
      
    } catch (error) {
      console.error('加载更多消息失败:', error);
      // 恢复加载状态
      setPagination(prev => ({
        ...prev,
        [conversationId]: {
          ...currentPagination,
          loadingMore: false
        }
      }));
    }
  };

  // Load messages when currentConversation changes
  useEffect(() => {
    if (assistantId && typeof assistantId === 'string' && assistantId.trim() && 
        currentConversation?.id) {
      let cancelled = false
      const loadMessages = async () => {
        try {
          // 初始化分页状态
          setPagination(prev => ({
            ...prev,
            [currentConversation.id]: {
              currentPage: 1,
              totalPages: 1,
              hasMore: true,
              loadingMore: false
            }
          }));
          
          // 1. 立即加载缓存消息，让用户能立即看到历史聊天
          const cachedMsgs = getCachedMessages(user?.id, assistantId, currentConversation.id)
          if (cachedMsgs && cachedMsgs.length) {
            const formattedCached: Message[] = cachedMsgs.map((m: any) => ({
              id: m.id,
              type: m.type,
              content: m.content,
              timestamp: new Date(m.timestamp),
              status: m.status,
              attachments: m.attachments || []
            }))
            dispatch(setMessages({ conversationId: currentConversation.id, messages: formattedCached }))
          } else {
            // 如果没有缓存，显示加载状态
            dispatch(setLoading(true));
          }

          // 2. 异步从API获取第一页消息
          const messages = await listMessages({ 
            assistant_id: assistantId,
            conversation_id: currentConversation.id,
            userId: user?.id,
            page: 1,
            limit: 20 // 每页20条消息
          });
          
          if (cancelled) return
          
          // 使用辅助函数格式化消息
          const formattedMessages: Message[] = formatMessages(messages);
          
          // 获取当前缓存的消息列表
          const currentMessages = messagesMap?.[assistantId]?.[currentConversation.id] || [];
          
          // 合并消息，使用消息 ID 进行去重（更可靠）
          const messageMap = new Map<string, Message>();
          
          // 辅助函数：生成消息的唯一 key，优先使用消息 ID
          const getMessageKey = (msg: Message): string => {
            // 如果消息 ID 是有效的（不是临时生成的），使用 ID 作为 key
            if (msg.id && !msg.id.startsWith('msg-')) {
              return msg.id;
            }
            // 否则使用内容 + 时间戳作为 key
            return `${msg.type}-${msg.content.substring(0, 100)}-${msg.timestamp.getTime()}`;
          };
          
          // 先添加缓存消息
          currentMessages.forEach(msg => {
            messageMap.set(getMessageKey(msg), msg);
          });
          
          // 再添加 API 消息（会覆盖重复的缓存消息）
          formattedMessages.forEach(msg => {
            messageMap.set(getMessageKey(msg), msg);
          });
          
          // 转换为数组并按时间排序
          const finalMessages = Array.from(messageMap.values()).sort((a, b) => {
            const ta = a.timestamp.getTime();
            const tb = b.timestamp.getTime();
            const timeDiff = ta - tb;
            
            // 主要按时间排序（允许1秒内的时间差异，保持原始问答顺序）
            if (Math.abs(timeDiff) > 1000) return timeDiff;
            
            // 对于时间相近的消息（1秒内），保持原始顺序
            // 不强制用户消息在前，这样可以保持天然的问答顺序
            // 例如：用户消息1 -> 助手消息1 -> 用户消息2 -> 助手消息2
            return 0;
          });
          
          // 3. 存储到Redux，更新UI
          dispatch(setMessages({ conversationId: currentConversation.id, messages: finalMessages }));
          
          // 4. 更新缓存
          setCachedMessages(user?.id, assistantId, currentConversation.id, finalMessages.map((m: any) => ({
            id: m.id,
            type: m.type,
            content: m.content,
            timestamp: m.timestamp.toISOString(),
            status: m.status,
            attachments: m.attachments || []
          })));
          
          // 5. 更新分页状态
          setPagination(prev => ({
            ...prev,
            [currentConversation.id]: {
              currentPage: 1,
              totalPages: Math.ceil(finalMessages.length / 20),
              hasMore: messages.length >= 20, // 如果返回的消息数量等于每页限制，说明可能还有更多
              loadingMore: false
            }
          }));

        } catch (error) {
          console.error('加载消息失败:', error);
          // 如果缓存不存在且API请求失败，显示空消息列表
          if (!getCachedMessages(user?.id, assistantId, currentConversation.id)?.length) {
            dispatch(setMessages({ conversationId: currentConversation.id, messages: [] }));
          }
        } finally {
          // 无论如何都要关闭加载状态
          dispatch(setLoading(false));
        }
      };
      loadMessages();
      return () => {
        cancelled = true
      }
    } else {
      console.log('不满足加载消息的条件');
    }
  }, [assistantId, currentConversation?.id, dispatch]); // 移除messagesMap依赖，防止无限循环

  // Persist conversations to cache whenever they change for the current assistant
  useEffect(() => {
    if (!assistantId || !assistantId.trim()) return
    // conversations 现在是嵌套对象，获取当前助手的会话列表
    const currentConversations = (conversations as any)?.[assistantId]
    if (!Array.isArray(currentConversations)) return

    const payload = currentConversations.map((c: any) => ({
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
      isPinned: Boolean(c.isPinned)
    }))

    setCachedConversations(user?.id, assistantId, payload)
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
    setCachedMessages(user?.id, assistantId, currentConversation.id, formatted)
  }, [assistantId, currentConversation?.id, messagesMap])

  // Setup PostMessage API listeners
  useEffect(() => {
    const unsubscribe = postMessageAPI.on('CHAT_INITIALIZED', () => {
      // Handle chat initialization event
    });

    return () => {
      unsubscribe();
    };
  }, []);


  const handleNewChat = useCallback(() => {
    const newConv = {
      id: crypto.randomUUID(),
      title: '新对话',
      messageCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    dispatch(addConversation(newConv))
    dispatch(setCurrentConversation(newConv))
  }, [dispatch])

  return (
    <ChatContainer className={className} style={style}>
      <Sidebar onNewChat={handleNewChat} />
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
        
        <MessageArea 
          onLoadMore={() => currentConversation?.id && loadMoreMessages(currentConversation.id)} 
        />
        <InputArea />
      </MainContent>
      <ChatSettingsModal open={openSettings} onClose={() => setOpenSettings(false)} />
    </ChatContainer>
  );
};

export default ChatInterface;
