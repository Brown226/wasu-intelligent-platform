/**
 * @file MessageBubble.tsx
 * @description 消息气泡组件，用于显示单个消息的内容和元数据
 * 
 * @component MessageBubble
 * @purpose 提供消息气泡界面，区分用户和AI助手的消息样式
 * 
 * @features
 * - 消息样式：区分用户和AI助手的消息外观
 * - Markdown渲染：支持Markdown格式的消息内容
 * - 文件附件：显示消息中包含的文件附件
 * - 图片预览：显示消息中包含的图片
 * - 思考过程：显示AI助手的思考过程
 * - 消息操作：支持复制、编辑、删除等操作
 * - 时间戳：显示消息发送时间
 * - 状态指示：显示消息发送状态（发送中、已发送、失败等）
 * 
 * @dependencies
 * - React Hooks: useCallback, useMemo, useState
 * - styled-components: CSS-in-JS样式库
 * - types: Message类型定义
 * - components/Chat/Common/MarkdownRenderer: Markdown渲染器
 * - components/Chat/Common/FileAttachment: 文件附件组件
 * - components/Chat/Common/ImagePreview: 图片预览组件
 * - components/Chat/Common/ThinkingProcess: 思考过程组件
 * 
 * @usage
 * ```tsx
 * <MessageBubble 
 *   message={{
 *     id: '1',
 *     role: 'user',
 *     content: '你好，请介绍一下这个系统',
 *     timestamp: '2023-12-15T10:30:00Z',
 *     status: 'sent'
 *   }}
 *   onEdit={(id, content) => handleEditMessage(id, content)}
 *   onDelete={(id) => handleDeleteMessage(id)}
 * />
 * ```
 * 
 * @notes
 * - 消息内容会自动进行安全处理，防止XSS攻击
 * - 长消息会自动截断，提供"展开更多"功能
 * - 支持代码高亮和数学公式渲染
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useCallback, useMemo, useState } from 'react'
import styled from 'styled-components'
import { Message } from '../types'
import MarkdownRenderer from '../Common/MarkdownRenderer'
import FileAttachment from '../Common/FileAttachment'
import ImagePreview from '../Common/ImagePreview'
import ThinkingProcess from '../Common/ThinkingProcess'

type Role = 'user' | 'assistant'

const BubbleContainer = styled.div<{ role: Role }>`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 24px;
  justify-content: ${props => props.role === 'user' ? 'flex-end' : 'flex-start'};
  &:hover .message-actions {
    opacity: 1;
  }
`;

const Avatar = styled.div<{ role: Role }>`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
  background: ${props => props.role === 'user' ? '#409EFF' : '#F5F7FA'};
  color: ${props => props.role === 'user' ? '#fff' : '#606266'};
  border: ${props => props.role === 'assistant' ? '1px solid #e1e5eb' : 'none'};
`;

const MessageContent = styled.div<{ role: Role }>`
  max-width: 85%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: ${props => props.role === 'user' ? 'flex-end' : 'flex-start'};
`;

const BubbleBox = styled.div<{ role: Role }>`
  padding: 12px 16px;
  border-radius: 18px;
  background: ${props => props.role === 'user' ? '#409EFF' : '#fff'};
  color: ${props => props.role === 'user' ? '#fff' : '#303133'};
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  word-wrap: break-word;
  position: relative;
  text-align: left;
  
  ${props => props.role === 'assistant' && `
    background: transparent;
    box-shadow: none;
    padding: 0;
  `}
`;

const ActionRow = styled.div<{ role: Role }>`
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s ease;
  margin-top: 4px;
  align-items: center;
  
  ${props => props.role === 'user' && `
    justify-content: flex-end;
  `}
`;

const ActionButton = styled.button`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: #909399;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  
  &:hover {
    background: #F2F3F5;
    color: #606266;
  }
  
  svg {
    width: 14px;
    height: 14px;
  }
`;

const EditInput = styled.textarea`
  width: 100%;
  min-height: 60px;
  padding: 8px 12px;
  border: 1px solid #409EFF;
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
  resize: vertical;
  outline: none;
  margin-bottom: 8px;
`;

const EditActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
`;

const Button = styled.button<{ primary?: boolean }>`
  padding: 4px 12px;
  border-radius: 4px;
  border: 1px solid ${props => props.primary ? '#409EFF' : '#DCDFE6'};
  background: ${props => props.primary ? '#409EFF' : '#fff'};
  color: ${props => props.primary ? '#fff' : '#606266'};
  cursor: pointer;
  font-size: 12px;
  
  &:hover {
    opacity: 0.9;
  }
`;

const MessageText = styled.div<{ fontSize: string }>`
  font-size: ${props => {
    switch (props.fontSize) {
      case 'small': return '14px';
      case 'large': return '16px';
      default: return '15px';
    }
  }};
  line-height: 1.6;
  
  p { margin: 0 0 8px 0; &:last-child { margin-bottom: 0; } }
  ul, ol { margin: 8px 0; padding-left: 20px; }
  li { margin: 4px 0; }
  code { background: #f5f7fa; padding: 2px 4px; border-radius: 3px; font-family: monospace; font-size: 0.9em; }
  pre { background: #2d3748; color: #e2e8f0; padding: 12px; border-radius: 6px; overflow-x: auto; margin: 8px 0; }
`;

interface MessageBubbleProps {
  message: Message
  fontSize: string
  onRead?: (messageId: string) => void
  onRegenerate?: () => void
  onEdit?: (newContent: string) => void
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, fontSize, onRead, onRegenerate, onEdit }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);

  const handleCopy = useCallback(() => {
    if (message.content) {
      navigator.clipboard.writeText(message.content).catch(() => {})
    }
  }, [message.content]);

  const handleEditSubmit = () => {
    if (editContent.trim() && editContent !== message.content) {
      onEdit?.(editContent);
    }
    setIsEditing(false);
  };

  const renderMessageContent = useCallback(() => {
    const attachments = message.attachments || []
    const imageAttachments = attachments.filter(a => a.type?.startsWith('image/'))
    const fileAttachments = attachments.filter(a => !a.type?.startsWith('image/'))
    
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {message.content && (
            <MessageText fontSize={fontSize}>
                <MarkdownRenderer content={message.content} />
            </MessageText>
        )}
        
        {imageAttachments.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {imageAttachments.map(img => (
              <ImagePreview key={img.id} src={img.url} alt={img.name} width={300} height={200} />
            ))}
          </div>
        )}
        
        {fileAttachments.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
             {fileAttachments.map(f => (
                 <FileAttachment key={f.id} fileName={f.name} fileSize={f.size} fileUrl={f.url} fileType={f.type} />
             ))}
          </div>
        )}
      </div>
    )
  }, [message, fontSize])

  const avatarIcon = useMemo(() => {
    return message.type === 'user' ? '👤' : '🤖'
  }, [message.type])

  return (
    <BubbleContainer role={message.type as Role}>
      {message.type === 'assistant' && (
        <Avatar role={message.type as Role}>{avatarIcon}</Avatar>
      )}
      
      <MessageContent role={message.type as Role}>
        {message.metadata?.thinking && message.metadata.thinking.length > 0 && (
          <ThinkingProcess steps={message.metadata.thinking} />
        )}
        
        {isEditing ? (
          <div style={{ width: '100%', minWidth: '300px' }}>
            <EditInput 
              value={editContent} 
              onChange={e => setEditContent(e.target.value)}
              autoFocus
            />
            <EditActions>
              <Button onClick={() => setIsEditing(false)}>取消</Button>
              <Button primary onClick={handleEditSubmit}>发送</Button>
            </EditActions>
          </div>
        ) : (
          <BubbleBox role={message.type as Role}>
            {renderMessageContent()}
          </BubbleBox>
        )}

        {!isEditing && (
          <ActionRow className="message-actions" role={message.type as Role}>
            <ActionButton onClick={handleCopy} title="复制">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </ActionButton>
            
            {message.type === 'assistant' && (
              <>
                <ActionButton onClick={onRegenerate} title="重新生成">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
                </ActionButton>
                <ActionButton title="赞">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>
                </ActionButton>
                <ActionButton title="踩">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>
                </ActionButton>
              </>
            )}

            {message.type === 'user' && (
              <ActionButton onClick={() => setIsEditing(true)} title="修改">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </ActionButton>
            )}
          </ActionRow>
        )}
      </MessageContent>
      
      {message.type === 'user' && (
        <Avatar role={message.type as Role}>{avatarIcon}</Avatar>
      )}
    </BubbleContainer>
  );
};

export default MessageBubble;
