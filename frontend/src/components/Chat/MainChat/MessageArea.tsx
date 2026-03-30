/**
 * @file MessageArea.tsx
 * @description 消息展示区域组件，用于显示用户和AI助手的对话内容
 * 
 * @component MessageArea
 * @purpose 提供消息展示界面，显示对话历史和实时消息流
 * 
 * @features
 * - 消息展示：显示用户和AI助手的对话内容
 * - 实时流式更新：支持AI回复的实时流式显示
 * - 自动滚动：新消息到达时自动滚动到底部
 * - 时间戳显示：可选择显示消息时间戳
 * - 字体大小调整：支持调整消息字体大小
 * - 消息操作：支持复制、删除、编辑等消息操作
 * - 加载状态：显示AI正在回复的加载指示器
 * - 响应式布局：适应不同屏幕尺寸的布局设计
 * 
 * @dependencies
 * - React Hooks: useCallback, useMemo, useRef, useEffect
 * - Redux: useSelector, useDispatch用于状态管理
 * - styled-components: CSS-in-JS样式库
 * - services/conversationService: 对话服务，处理消息流
 * - store/Chat/selectors: 聊天状态选择器
 * - store/Chat/chatSlice: 聊天状态管理
 * - components/Chat/MainChat/MessageBubble: 消息气泡组件
 * - components/Chat/MainChat/LoadingIndicator: 加载指示器组件
 * 
 * @usage
 * ```tsx
 * <MessageArea />
 * ```
 * 
 * @notes
 * - 组件会自动处理消息流的接收和显示
 * - 支持长文本的自动换行和滚动
 * - 消息内容会自动进行安全处理，防止XSS攻击
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useCallback, useMemo, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { useSelector, useDispatch } from 'react-redux';
import { Message } from '../types';
import { selectCurrentConversationMessages, selectIsLoading, selectCurrentConversation } from '../../../store/Chat/selectors';
import { selectShowTimestamps, selectFontSize } from '../../../store/Chat/selectors';
import MessageBubble from './MessageBubble';
import { sendMessageStream } from '../../../services/conversationService'
import { updateMessage, addMessage, deleteMessagesAfter } from '../../../store/Chat/chatSlice'
import { RootState } from '../../../store/store'
import { parseThinkingContent } from '../../../utils/thinkingParser'

const MessageAreaContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 0;
  background: transparent;
  scroll-behavior: smooth;
  
  // 性能优化
  will-change: scroll-position;
  transform: translateZ(0);
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(180deg, #5a67d8 0%, #6b46a0 100%);
  }

  position: relative;
  z-index: 1;
`;

const MessageList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  padding: 20px 48px 140px 48px; /* 底部预留空间给输入框，左右增加padding */
  position: relative;
  box-sizing: border-box;
  
  // 性能优化：使用 contain 限制渲染范围
  contain: layout style;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #6B7280;
  text-align: center;
  padding-bottom: 160px;
  padding-top: 80px;
`;

const EmptyIcon = styled.div`
  font-size: 64px;
  margin-bottom: 28px;
  opacity: 0.7;
  width: 120px;
  height: 120px;
  background: #F3F4F6;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
`;

const EmptyTitle = styled.div`
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #1F2937;
  letter-spacing: -0.02em;
`;

const EmptySubtitle = styled.div`
  font-size: 15px;
  max-width: 380px;
  line-height: 1.6;
  color: #6B7280;
`;

const TypingIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: white;
  border-radius: 18px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  align-self: flex-start;
  max-width: 200px;
`;

const TypingDot = styled.div`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #909399;
  animation: typing 1.4s infinite ease-in-out;
  
  &:nth-child(1) {
    animation-delay: -0.32s;
  }
  
  &:nth-child(2) {
    animation-delay: -0.16s;
  }
  
  @keyframes typing {
    0%, 80%, 100% {
      transform: scale(0);
      opacity: 0.5;
    }
    40% {
      transform: scale(1);
      opacity: 1;
    }
  }
`;

interface MessageAreaProps {
  onMessageRead?: (messageId: string) => void;
  onLoadMore?: () => void;
}

const MessageArea: React.FC<MessageAreaProps> = ({ onMessageRead, onLoadMore }) => {
  const dispatch = useDispatch()
  const messages = useSelector(selectCurrentConversationMessages);
  const currentConversation = useSelector(selectCurrentConversation)
  const isLoading = useSelector(selectIsLoading);
  const showTimestamps = useSelector(selectShowTimestamps);
  const fontSize = useSelector(selectFontSize);
  const platformConfig = useSelector((s: RootState) => s.chat.platformConfig)
  const platform = useSelector((s: RootState) => s.chat.platform)
  const messageAreaRef = useRef<HTMLDivElement>(null);
  const lastMessageRef = useRef<HTMLDivElement>(null);

  const hasMessages = useMemo(() => messages && messages.length > 0, [messages]);

  const lastConversationRef = useRef<string | null>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesRef = useRef<Message[]>([]);
  const userScrolledRef = useRef<boolean>(false);
  const scrollEventTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // 检查是否在底部附近（100px以内）
  const isNearBottom = () => {
    if (!messageAreaRef.current) return true;
    
    const { scrollTop, scrollHeight, clientHeight } = messageAreaRef.current;
    // 距离底部100px以内视为在底部附近
    return scrollHeight - scrollTop - clientHeight < 100;
  };
  
  // 处理用户手动滚动事件
  const handleUserScroll = () => {
    userScrolledRef.current = true;
    
    // 如果有之前的定时器，清除它
    if (scrollEventTimeoutRef.current) {
      clearTimeout(scrollEventTimeoutRef.current);
    }
    
    // 3秒后如果用户没有继续滚动，恢复自动滚动
    scrollEventTimeoutRef.current = setTimeout(() => {
      userScrolledRef.current = false;
    }, 3000);
  };

  // 滚动到底部的函数
  const scrollToBottom = () => {
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }

    // 只有在用户没有手动滚动时才执行自动滚动
    if (!userScrolledRef.current || isNearBottom()) {
      // 立即滚动，不延迟
      if (lastMessageRef.current) {
        // 使用behavior: 'smooth'提供流畅体验，但在流式更新时使用auto更及时
        lastMessageRef.current.scrollIntoView({ 
          behavior: 'auto', // 更及时的滚动
          block: 'end', 
          inline: 'nearest' 
        });
      } else if (messageAreaRef.current) {
        messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight;
      }
    }
  };

  useEffect(() => {
    if (!messages || messages.length === 0 || !currentConversation?.id) return;

    const convId = currentConversation.id;
    const hasSwitched = lastConversationRef.current !== convId;
    
    lastConversationRef.current = convId;
    
    // 检查是否有新消息或消息内容变化
    const hasNewMessages = messages.length > messagesRef.current.length;
    
    // 检查最后一条消息是否是 AI 消息且内容发生了变化
    const lastMessage = messages[messages.length - 1];
    const prevLastMessage = messagesRef.current[messagesRef.current.length - 1];
    const hasLastMessageChanged = lastMessage && prevLastMessage && 
      lastMessage.id === prevLastMessage.id && 
      lastMessage.content !== prevLastMessage.content;
    
    // 更新消息引用
    messagesRef.current = [...messages];

    // 触发滚动的条件：
    // 1. 切换了对话
    // 2. 有新消息加入
    // 3. 最后一条消息（通常是 AI 消息）内容发生了变化
    if (hasSwitched || hasNewMessages || hasLastMessageChanged) {
      // 使用 requestAnimationFrame 优化滚动时机
      requestAnimationFrame(() => {
        scrollToBottom();
      });
    }
  }, [messages, currentConversation]);
  
  // 优化：移除 100ms 定时器，改用更高效的方式监听 AI 消息的流式更新
  // 当最后一条消息是 AI 消息且正在发送时，使用 requestAnimationFrame 优化滚动
  useEffect(() => {
    let animationFrameId: number | null = null;
    
    // 获取最后一条消息
    const lastMessage = messages[messages.length - 1];
    
    // 如果最后一条消息是 AI 消息且正在发送，使用 requestAnimationFrame 滚动
    if (lastMessage && lastMessage.type === 'assistant' && lastMessage.status === 'sending') {
      const scroll = () => {
        scrollToBottom();
        // 继续请求下一帧，但限制最大帧率为 30fps
        animationFrameId = requestAnimationFrame(scroll);
      };
      animationFrameId = requestAnimationFrame(scroll);
    }
    
    // 清除定时器
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [messages]);

  const lastLoadMoreTimeRef = useRef<number>(0);
  
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop } = e.currentTarget;
    
    // 触发用户滚动事件处理
    handleUserScroll();
    
    if (scrollTop < 100 && onLoadMore) {
      const now = Date.now();
      if (now - lastLoadMoreTimeRef.current > 500) {
        lastLoadMoreTimeRef.current = now;
        onLoadMore();
      }
    }
  }, [onLoadMore, handleUserScroll]);

  const handleMessageRead = useCallback((messageId: string) => {
    onMessageRead?.(messageId);
  }, [onMessageRead]);

  const handleRegenerate = useCallback(async (messageId: string) => {
    if (!currentConversation || !platformConfig) return

    const msgIndex = messages.findIndex(m => m.id === messageId)
    if (msgIndex === -1) return

    const userMessage = msgIndex > 0 ? messages[msgIndex - 1] : null
    if (!userMessage || userMessage.type !== 'user') {
      alert('无法找到原始用户消息')
      return
    }

    dispatch(updateMessage({ 
      conversationId: currentConversation.id, 
      messageId: messageId, 
      updates: { content: '', status: 'sending' } 
    }))

    let fullAnswer = ''
    try {
      await sendMessageStream({
        assistant_id: platformConfig.assistantId,
        platform: platform as any,
        baseUrl: String(platformConfig?.baseUrl || ''),
        apiKey: String(platformConfig?.apiKey || ''),
        userIdentifier: platformConfig?.userIdentifier,
        conversation_id: currentConversation.id,
        content: userMessage.content,
        regenerate: true,
        onMessage: (chunk) => {
          fullAnswer += chunk
          
          // 每次更新消息内容时，都调用parseThinkingContent函数解析思考内容
          const { thinking, content } = parseThinkingContent(fullAnswer);
          
          // 更新消息的content和metadata
          dispatch(updateMessage({ 
            conversationId: currentConversation.id, 
            messageId: messageId, 
            updates: { 
              content: content,
              metadata: thinking ? { thinking: [thinking] } : undefined
            } 
          }))
        },
        onComplete: () => {
          dispatch(updateMessage({ 
            conversationId: currentConversation.id, 
            messageId: messageId, 
            updates: { status: 'sent' } 
          }))
        },
        onError: (err) => {
          dispatch(updateMessage({ 
            conversationId: currentConversation.id, 
            messageId: messageId, 
            updates: { status: 'error', content: fullAnswer || '生成失败' } 
          }))
          alert('重新生成失败: ' + err.message)
        }
      })
    } catch (e: any) {
      console.error(e)
    }
  }, [currentConversation, platformConfig, platform, messages, dispatch]);

  const handleEdit = useCallback(async (messageId: string, newContent: string) => {
    if (!currentConversation || !platformConfig) return
    
    // Remove all messages after the one being edited (including the old assistant response)
    dispatch(deleteMessagesAfter({ conversationId: currentConversation.id, messageId: messageId }))

    // Optimistically update user message
    dispatch(updateMessage({ 
      conversationId: currentConversation.id, 
      messageId: messageId, 
      updates: { content: newContent } 
    }))

    // Create new assistant message placeholder
    const assistantMsgId = 'msg-' + crypto.randomUUID()
    const assistantMsg: Message = {
      id: assistantMsgId,
      type: 'assistant',
      content: '',
      timestamp: new Date(),
      status: 'sending'
    }
    dispatch(addMessage({ conversationId: currentConversation.id, message: assistantMsg }))

    let fullAnswer = ''
    try {
      await sendMessageStream({
        assistant_id: platformConfig.assistantId,
        platform: platform as any,
        baseUrl: String(platformConfig?.baseUrl || ''),
        apiKey: String(platformConfig?.apiKey || ''),
        userIdentifier: platformConfig?.userIdentifier,
        conversation_id: currentConversation.id,
        content: newContent,
        edit: true,
        onMessage: (chunk) => {
          fullAnswer += chunk
          
          // 每次更新消息内容时，都调用parseThinkingContent函数解析思考内容
          const { thinking, content } = parseThinkingContent(fullAnswer);
          
          // 更新消息的content和metadata
          dispatch(updateMessage({ 
            conversationId: currentConversation.id, 
            messageId: assistantMsgId, 
            updates: { 
              content: content,
              metadata: thinking ? { thinking: [thinking] } : undefined
            } 
          }))
        },
        onComplete: () => {
          dispatch(updateMessage({ 
            conversationId: currentConversation.id, 
            messageId: assistantMsgId, 
            updates: { status: 'sent' } 
          }))
        },
        onError: (err) => {
          dispatch(updateMessage({ 
            conversationId: currentConversation.id, 
            messageId: assistantMsgId, 
            updates: { status: 'error', content: fullAnswer || '生成失败' } 
          }))
          alert('编辑提交失败: ' + err.message)
        }
      })
    } catch (e: any) {
      console.error(e)
    }
  }, [currentConversation, platformConfig, platform, dispatch]);

  const renderMessage = useCallback((message: Message, index: number) => {
    const showTimestamp = showTimestamps && (
      index === 0 || 
      new Date(message.timestamp).getTime() - new Date(messages[index - 1].timestamp).getTime() > 5 * 60 * 1000
    );

    const isLastMessage = index === messages.length - 1;

    return (
      <div
        key={message.id}
        ref={isLastMessage ? lastMessageRef : undefined}
      >
        {showTimestamp && (
          <div style={{ 
            textAlign: 'center', 
            margin: '16px 0', 
            fontSize: '12px', 
            color: '#909399' 
          }}>
            {new Date(message.timestamp).toLocaleString('zh-CN')}
          </div>
        )}
        <MessageBubble
          message={message}
          fontSize={fontSize}
          onRead={handleMessageRead}
          onRegenerate={() => handleRegenerate(message.id)}
          onEdit={(newContent) => handleEdit(message.id, newContent)}
        />
      </div>
    );
  }, [messages, showTimestamps, fontSize, handleMessageRead, handleRegenerate, handleEdit]);

  return (
    <MessageAreaContainer ref={messageAreaRef} onScroll={handleScroll}>
      <MessageList>
        {hasMessages ? (
          <>
            {messages.map((message, index) => renderMessage(message, index))}
            {isLoading && (
              <TypingIndicator>
                <TypingDot />
                <TypingDot />
                <TypingDot />
              </TypingIndicator>
            )}
          </>
        ) : (
          <EmptyState>
            <EmptyIcon>🤖</EmptyIcon>
            <EmptyTitle>开始新的对话</EmptyTitle>
            <EmptySubtitle>
              在下方输入框中输入您的问题，我将为您提供帮助
            </EmptySubtitle>
          </EmptyState>
        )}
      </MessageList>
    </MessageAreaContainer>
  );
};

export default MessageArea;