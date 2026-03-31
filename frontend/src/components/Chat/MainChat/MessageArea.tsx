/**
 * @file MessageArea.tsx
 * @description 消息展示区域组件，使用 CSS 优化长对话性能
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
  overflow-x: hidden;
  background: transparent;
  position: relative;
  z-index: 1;
  scroll-behavior: smooth;
  will-change: scroll-position;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: #d1d5db;
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: #9ca3af;
  }
`;

const MessageList = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: 16px 0;
  padding-bottom: 160px;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: calc(100vh - 320px);
  color: #6B7280;
  text-align: center;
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
  margin: 8px 48px;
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

const Timestamp = styled.div`
  text-align: center;
  margin: 16px 0;
  font-size: 12px;
  color: #909399;
`;

interface MessageAreaProps {
  onMessageRead?: (messageId: string) => void;
}

const MessageArea: React.FC<MessageAreaProps> = ({ onMessageRead }) => {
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

  useEffect(() => {
    if (!messages || messages.length === 0 || !currentConversation?.id) return;

    const convId = currentConversation.id;
    if (lastConversationRef.current !== convId) {
      lastConversationRef.current = convId;
      setTimeout(() => {
        messageAreaRef.current?.scrollTo({
          top: messageAreaRef.current.scrollHeight,
          behavior: 'smooth'
        });
      }, 100);
    }
  }, [messages, currentConversation]);

  useEffect(() => {
    if (isLoading && messageAreaRef.current) {
      messageAreaRef.current.scrollTo({
        top: messageAreaRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [isLoading]);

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
          const { thinking, content } = parseThinkingContent(fullAnswer);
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

    dispatch(deleteMessagesAfter({ conversationId: currentConversation.id, messageId: messageId }))

    dispatch(updateMessage({
      conversationId: currentConversation.id,
      messageId: messageId,
      updates: { content: newContent }
    }))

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
          const { thinking, content } = parseThinkingContent(fullAnswer);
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
      <div key={message.id} ref={isLastMessage ? lastMessageRef : undefined}>
        {showTimestamp && (
          <Timestamp>
            {new Date(message.timestamp).toLocaleString('zh-CN')}
          </Timestamp>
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
    <MessageAreaContainer ref={messageAreaRef}>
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
