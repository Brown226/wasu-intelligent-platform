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
 * - AI回复转换：支持将AI回复转换为Word、Excel、PPT等格式
 * 
 * @dependencies
 * - React Hooks: useCallback, useMemo, useState
 * - styled-components: CSS-in-JS样式库
 * - types: Message类型定义
 * - components/Chat/Common/MarkdownRenderer: Markdown渲染器
 * - components/Chat/Common/FileAttachment: 文件附件组件
 * - components/Chat/Common/ImagePreview: 图片预览组件
 * - components/Chat/Common/ThinkingProcess: 思考过程组件
 * - components/Common/ContextMenu: 右键菜单组件
 * - utils/contentAnalyzer: 内容分析和格式推荐
 * - services/api: API调用函数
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
 * - AI回复支持右键菜单转换为文档格式
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useCallback, useMemo, useState } from 'react'
import styled from 'styled-components'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { Message } from '../types'
import MarkdownRenderer from '../Common/MarkdownRenderer'
import SingleFileAttachment from '../Common/SingleFileAttachment'
import SingleImagePreview from '../Common/SingleImagePreview'
import ContextMenu, { ContextMenuOption } from '../../Common/ContextMenu'
import { analyzeContentFormat, RecommendedFormat } from '../../../utils/contentAnalyzer'
import { reverseConvert, downloadBlob } from '../../../services/api'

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

  // 性能优化：使用 will-change 和 transform
  will-change: transform;
  transform: translateZ(0);
  
  // 消息进入动画 - 只对最新的一条消息应用动画
  &.animate-in {
    animation: messageSlideIn 0.3s ease-out;
  }

  @keyframes messageSlideIn {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const Avatar = styled.div<{ role: Role }>`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
  background: ${props => props.role === 'user'
    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    : 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)'};
  box-shadow: ${props => props.role === 'user'
    ? '0 4px 10px rgba(102, 126, 234, 0.3)'
    : '0 2px 6px rgba(0, 0, 0, 0.1)'};
  color: ${props => props.role === 'user' ? '#fff' : '#6B7280'};
  border: 2px solid ${props => props.role === 'assistant' ? '#fff' : 'transparent'};
`;

const MessageContent = styled.div<{ role: Role }>`
  max-width: 90%;
  width: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: ${props => props.role === 'user' ? 'flex-end' : 'flex-start'};
  box-sizing: border-box;
`;

const BubbleBox = styled.div<{ role: Role }>`
  padding: 16px 20px;
  border-radius: 20px;
  background: ${props => props.role === 'user'
    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    : 'linear-gradient(135deg, #ffffff 0%, #fefeff 100%)'};
  color: ${props => props.role === 'user' ? '#FFFFFF' : '#1F2937'};
  box-shadow: ${props => props.role === 'user'
    ? '0 4px 15px rgba(102, 126, 234, 0.4), 0 0 20px rgba(102, 126, 234, 0.2)'
    : '0 2px 12px rgba(0, 0, 0, 0.08)'};
  word-wrap: break-word;
  position: relative;
  text-align: left;
  border: ${props => props.role === 'assistant' ? '1px solid rgba(102, 126, 234, 0.15)' : 'none'};
  border-bottom-left-radius: ${props => props.role === 'user' ? '18px' : '4px'};
  border-bottom-right-radius: ${props => props.role === 'user' ? '4px' : '18px'};
`;

const ActionRow = styled.div<{ role: Role }>`
  display: flex;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.2s ease;
  margin-top: 8px;
  align-items: center;
  
  ${props => props.role === 'user' && `
    justify-content: flex-end;
  `}
`;

const ActionButton = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid transparent;
  background: transparent;
  color: #9CA3AF;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  
  &:hover {
    background: #F3F4F6;
    color: #4B5563;
    border-color: #E5E7EB;
  }
  
  svg {
    width: 16px;
    height: 16px;
  }
`;

const EditInput = styled.textarea`
  width: 100%;
  min-height: 80px;
  padding: 16px;
  border: 1px solid #3B82F6;
  border-radius: 12px;
  font-family: inherit;
  font-size: 14px;
  resize: vertical;
  outline: none;
  margin-bottom: 12px;
  background-color: #F9FAFB;
  transition: all 0.2s ease;
  
  &:focus {
    border-color: #2563EB;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    background-color: #ffffff;
  }
`;

const EditActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
`;

const Button = styled.button<{ primary?: boolean }>`
  padding: 8px 16px;
  border-radius: 12px;
  border: 1px solid ${props => props.primary ? '#3B82F6' : '#E5E7EB'};
  background: ${props => props.primary ? '#3B82F6' : '#fff'};
  color: ${props => props.primary ? '#fff' : '#6B7280'};
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.2s ease;
  
  &:hover {
    background: ${props => props.primary ? '#2563EB' : '#F9FAFB'};
    border-color: ${props => props.primary ? '#1D4ED8' : '#D1D5DB'};
    transform: translateY(-1px);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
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
  
  // 性能优化
  will-change: auto;
  contain: layout style paint;
  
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
  
  // 右键菜单状态
  const [contextMenuVisible, setContextMenuVisible] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });
  
  // 分析内容，获取推荐格式
  const recommendedFormat = useMemo<RecommendedFormat>(() => {
    if (message.type === 'assistant' && message.content) {
      return analyzeContentFormat(message.content);
    }
    return null;
  }, [message]);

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

  // 右键菜单事件处理
  const handleContextMenu = (e: React.MouseEvent) => {
    if (message.type === 'assistant' && message.content) {
      e.preventDefault();
      setContextMenuPosition({ x: e.clientX, y: e.clientY });
      setContextMenuVisible(true);
    }
  };

  // 关闭右键菜单
  const closeContextMenu = () => {
    setContextMenuVisible(false);
  };

  // 转换为文档格式
  const convertToFormat = async (format: string, formatName: string) => {
    if (!message.content) return;
    
    const loadingToast = toast.loading(`正在转换为${formatName}...`);
    
    try {
      const result = await reverseConvert(message.content, format);
      downloadBlob(result.blob, result.filename);
      toast.update(loadingToast, {
        render: `${formatName}转换成功！文件已下载`,
        type: 'success',
        isLoading: false,
        autoClose: 3000
      });
    } catch (error: any) {
      toast.update(loadingToast, {
        render: `转换为${formatName}失败：${error.message || '未知错误'}`,
        type: 'error',
        isLoading: false,
        autoClose: 5000
      });
    }
  };

  // 构建右键菜单选项
  const contextMenuOptions: ContextMenuOption[] = useMemo(() => {
    return [
      {
        id: 'word',
        label: '输出为Word',
        isRecommended: recommendedFormat === 'word',
        onClick: () => convertToFormat('docx', 'Word')
      },
      {
        id: 'excel',
        label: '输出为Excel',
        isRecommended: recommendedFormat === 'excel',
        onClick: () => convertToFormat('xlsx', 'Excel')
      },
      {
        id: 'ppt',
        label: '输出为PPT',
        isRecommended: recommendedFormat === 'ppt',
        onClick: () => convertToFormat('pptx', 'PPT')
      }
    ];
  }, [message.content, recommendedFormat]);

  // 简化和截断消息内容，避免显示过长的文件解析内容
  const simplifyContent = useCallback((content: string): string => {
    if (!content) return '';
    
    // 检查是否包含文件内容标记（支持多种格式）
    // 匹配 **文件内容** 或 **文件内容：** 或 **文件内容:**
    const fileContentPattern = /\*\*文件内容\*\*/;
    if (fileContentPattern.test(content) || content.includes('**文件内容')) {
      // 提取用户实际输入的问题（文件内容之前的部分）
      // 尝试多种分隔符格式
      const separators = [
        /\n?---\n?\*\*文件内容/,
        /\n?\*\*文件内容/,
        /---\n\*\*文件内容/
      ];
      
      for (const separator of separators) {
        const parts = content.split(separator);
        if (parts.length > 1) {
          const userQuestion = parts[0].trim();
          // 如果用户有输入问题，只显示问题
          if (userQuestion && userQuestion !== '阅读文件内容') {
            return userQuestion;
          }
        }
      }
      
      // 如果没有问题，显示简化提示
      return '阅读文件内容';
    }
    
    return content;
  }, []);

  // 格式化文件大小显示
  const formatFileSize = (size: number): string => {
    if (!size || isNaN(size)) return '';
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };

  // 获取文件扩展名
  const getFileExtension = (filename: string): string => {
    if (!filename) return '';
    const parts = filename.split('.');
    return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : '';
  };

  // 获取文件图标
  const getFileIcon = (filename: string): string => {
    const ext = getFileExtension(filename).toLowerCase();
    const iconMap: { [key: string]: string } = {
      'docx': '📄',
      'doc': '📄',
      'xlsx': '📊',
      'xls': '📊',
      'pptx': '📽️',
      'ppt': '📽️',
      'pdf': '📕',
      'txt': '📝',
      'md': '📝',
      'jpg': '🖼️',
      'jpeg': '🖼️',
      'png': '🖼️',
      'gif': '🖼️',
    };
    return iconMap[ext] || '📎';
  };

  const renderMessageContent = useCallback(() => {
    const attachments = message.attachments || []
    const supportedImageTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml']
    const imageAttachments = attachments.filter(a => {
      if (!a.type?.startsWith('image/')) return false
      if (a.url.startsWith('data:')) {
        try {
          const mimeType = a.url.split(';')[0].replace('data:', '')
          return supportedImageTypes.includes(mimeType)
        } catch {
          return false
        }
      }
      return supportedImageTypes.includes(a.type)
    })
    const fileAttachments = attachments.filter(a => !a.type?.startsWith('image/'))
    
    // 检查是否有关联的文件（来自MarkItDown转换）
    const hasFileContext = message.metadata?.fileContext || fileAttachments.length > 0
    const hasFileContentInMessage = message.content?.includes('**文件内容')
    
    // 简化显示的内容
    const displayContent = simplifyContent(message.content || '');
    
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* 文件卡片网格 - 显示在消息上方 */}
        {(fileAttachments.length > 0 || hasFileContext) && (
          <div style={{ 
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: '12px',
            maxWidth: '600px'
          }}>
            {fileAttachments.map(file => (
              <div 
                key={file.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  backgroundColor: '#f5f7fa',
                  border: '1px solid #e4e7ed',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#ebeef5';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#f5f7fa';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ 
                  width: '40px', 
                  height: '40px', 
                  borderRadius: '8px',
                  backgroundColor: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px'
                }}>
                  {getFileIcon(file.name)}
                </div>
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '4px',
                  flex: 1,
                  minWidth: 0
                }}>
                  <div style={{ 
                    fontSize: '14px', 
                    fontWeight: '500', 
                    color: '#262626',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {file.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#8c8c8c' }}>
                    {getFileExtension(file.name)} {formatFileSize(file.size)}
                  </div>
                </div>
              </div>
            ))}
            
            {/* 从 metadata 显示文件信息 */}
            {message.metadata?.fileContext && !Array.isArray(message.metadata.fileContext) && (
              <div 
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  backgroundColor: '#f5f7fa',
                  border: '1px solid #e4e7ed',
                  borderRadius: '12px'
                }}
              >
                <div style={{ 
                  width: '40px', 
                  height: '40px', 
                  borderRadius: '8px',
                  backgroundColor: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px'
                }}>
                  {getFileIcon(message.metadata.fileContext.fileName)}
                </div>
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '4px',
                  flex: 1,
                  minWidth: 0
                }}>
                  <div style={{ 
                    fontSize: '14px', 
                    fontWeight: '500', 
                    color: '#262626',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {message.metadata.fileContext.fileName}
                  </div>
                  <div style={{ fontSize: '12px', color: '#8c8c8c' }}>
                    {message.metadata.fileContext.fileSize}
                  </div>
                </div>
              </div>
            )}
            
            {/* 从 metadata 显示多个文件 */}
            {message.metadata?.fileContext && Array.isArray(message.metadata.fileContext) && 
              message.metadata.fileContext.map((file, index) => (
                <div 
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 16px',
                    backgroundColor: '#f5f7fa',
                    border: '1px solid #e4e7ed',
                    borderRadius: '12px'
                  }}
                >
                  <div style={{ 
                    width: '40px', 
                    height: '40px', 
                    borderRadius: '8px',
                    backgroundColor: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '20px'
                  }}>
                    {getFileIcon(file.fileName)}
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '4px',
                    flex: 1,
                    minWidth: 0
                  }}>
                    <div style={{ 
                      fontSize: '14px', 
                      fontWeight: '500', 
                      color: '#262626',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {file.fileName}
                    </div>
                    <div style={{ fontSize: '12px', color: '#8c8c8c' }}>
                      {file.fileSize}
                    </div>
                  </div>
                </div>
              ))
            }
          </div>
        )}
        
        {message.status === 'error' ? (
          <div style={{ 
            color: '#ff4d4f', 
            padding: '12px', 
            backgroundColor: '#fff1f0', 
            borderRadius: '8px', 
            border: '1px solid #ffccc7',
            fontSize: '14px'
          }}>
            {message.content || '发送消息失败，请重试'}
          </div>
        ) : (
          displayContent && (
              <MessageText fontSize={fontSize}>
                  <MarkdownRenderer content={displayContent} />
              </MessageText>
          )
        )}
        
        {imageAttachments.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {imageAttachments.map(img => (
              <SingleImagePreview key={img.id} src={img.url} alt={img.name} width={300} height={200} />
            ))}
          </div>
        )}
      </div>
    )
  }, [message, fontSize, simplifyContent])

  const avatarIcon = useMemo(() => {
    return message.type === 'user' ? '👤' : '🤖'
  }, [message.type])

  return (
    <>
      <BubbleContainer role={message.type as Role}>
        {message.type === 'assistant' && (
          <Avatar role={message.type as Role}>{avatarIcon}</Avatar>
        )}
        
        <MessageContent role={message.type as Role}>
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
            <BubbleBox 
              role={message.type as Role} 
              onContextMenu={handleContextMenu}
            >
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
      
      {/* 转换提示组件 */}
      <ToastContainer
        position="top-right"
        theme="light"
        style={{ zIndex: 9999 }}
        toastStyle={{ zIndex: 99999 }}
      />

      {/* 右键菜单 */}
      <ContextMenu
        options={contextMenuOptions}
        position={contextMenuPosition}
        isVisible={contextMenuVisible}
        onClose={closeContextMenu}
      />
    </>
  );
};

export { MessageBubble as default };
