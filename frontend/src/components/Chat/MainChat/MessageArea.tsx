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
import LoadingIndicator from './LoadingIndicator';
import { sendMessageStream } from '../../../services/conversationService'
import { updateMessage, addMessage, deleteMessagesAfter } from '../../../store/Chat/chatSlice'
import { RootState } from '../../../store/store'

const MessageAreaContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 0;
  background: #fff;
  scroll-behavior: smooth;
  
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: #e5e7eb;
    border-radius: 3px;
  }
`;

const MessageList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-height: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 24px 24px 160px 24px; /* 底部预留空间给输入框 */
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #9ca3af;
  text-align: center;
  padding-bottom: 100px;
`;

const EmptyIcon = styled.div`
  font-size: 48px;
  margin-bottom: 24px;
  opacity: 0.8;
  width: 80px;
  height: 80px;
  background: #f3f4f6;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const EmptyTitle = styled.div`
  font-size: 18px;
  font-weight: 500;
  margin-bottom: 8px;
  color: #606266;
`;

const EmptySubtitle = styled.div`
  font-size: 14px;
  max-width: 300px;
  line-height: 1.5;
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
}

const MessageArea: React.FC<MessageAreaProps> = ({ onMessageRead }) => {
  const messages = useSelector(selectCurrentConversationMessages);
  const isLoading = useSelector(selectIsLoading);
  const showTimestamps = useSelector(selectShowTimestamps);
  const fontSize = useSelector(selectFontSize);
  const messageAreaRef = useRef<HTMLDivElement>(null);
  const lastMessageRef = useRef<HTMLDivElement>(null);

  const hasMessages = useMemo(() => messages && messages.length > 0, [messages]);

  const scrollToBottom = useCallback(() => {
    if (messageAreaRef.current) {
      messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleMessageRead = useCallback((messageId: string) => {
    onMessageRead?.(messageId);
  }, [onMessageRead]);

  const dispatch = useDispatch()
  const currentConversation = useSelector(selectCurrentConversation)
  const platformConfig = useSelector((s: RootState) => s.chat.platformConfig)
  const platform = useSelector((s: RootState) => s.chat.platform)

  const handleRegenerate = useCallback(async (messageId: string) => {
    if (!currentConversation || !platformConfig) return

    // Find the message to regenerate (assistant message)
    const msgIndex = messages.findIndex(m => m.id === messageId)
    if (msgIndex === -1) return
    
    // Clear current content and set to loading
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
        content: '', // Empty content signals regeneration of last user message
        regenerate: true,
        onMessage: (chunk) => {
          fullAnswer += chunk
          dispatch(updateMessage({ 
            conversationId: currentConversation.id, 
            messageId: messageId, 
            updates: { content: fullAnswer } 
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
    const assistantMsgId = 'msg-' + Math.random().toString(36).slice(2)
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
          dispatch(updateMessage({ 
            conversationId: currentConversation.id, 
            messageId: assistantMsgId, 
            updates: { content: fullAnswer } 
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

  const messageElements = useMemo(() => {
    if (!hasMessages) return null;

    return messages.map((message, index) => {
      const showTimestamp = showTimestamps && (
        index === 0 || 
        new Date(message.timestamp).getTime() - new Date(messages[index - 1].timestamp).getTime() > 5 * 60 * 1000
      );

      return (
        <div key={message.id} ref={index === messages.length - 1 ? lastMessageRef : undefined}>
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
    });
  }, [messages, hasMessages, showTimestamps, fontSize, handleMessageRead, handleRegenerate, handleEdit]);

  return (
    <MessageAreaContainer ref={messageAreaRef}>
      <MessageList>
        {hasMessages ? (
          <>
            {messageElements}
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