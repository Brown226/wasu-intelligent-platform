import React, { useCallback, useState, useRef, useEffect, memo } from 'react';
import ReactDOM from 'react-dom';
import styled, { keyframes } from 'styled-components';

// 定义旋转动画
const spin = keyframes`
  to { transform: rotate(360deg); }
`;
import { useDispatch, useSelector } from 'react-redux'
import { addConversation, addMessage, setInputValue, setLoading, updateMessage, setCurrentConversation, updateConversation } from '../../../store/Chat/chatSlice'
import { selectInputValue, selectIsLoading, selectCurrentConversation } from '../../../store/Chat/selectors'
import type { Attachment, Message, Conversation } from '../types'
import { compressImage, compressFile } from '../../../utils/fileUtils';
import { sendMessageStream, uploadFileToDify, convertFileToMarkdown } from '../../../services/conversationService'
import { parseThinkingContent } from '../../../utils/thinkingParser'
import { useSelector as useReduxSelector } from 'react-redux'
import { RootState } from '../../../store/store'

// ==================== 样式定义 ====================

const InputAreaContainer = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24px;
  background: linear-gradient(to top, rgba(245, 247, 250, 0.95) 60%, rgba(245, 247, 250, 0));
  display: flex;
  justify-content: center;
  z-index: 5;
  
  @media (max-width: 768px) {
    padding: 16px 12px;
  }
  
  @media (max-width: 480px) {
    padding: 12px 8px;
  }
`;

const InputWrapper = styled.div`
  width: 100%;
  max-width: 1200px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  padding: 12px 16px;
  border: 1px solid rgba(102, 126, 234, 0.2);
  box-shadow:
    0 4px 20px rgba(0, 0, 0, 0.08),
    0 0 0 1px rgba(255, 255, 255, 0.5) inset;
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
  
  @media (max-width: 768px) {
    padding: 10px 12px;
    border-radius: 16px;
  }
  
  @media (max-width: 480px) {
    padding: 8px 10px;
    border-radius: 12px;
  }

  &:focus-within {
    border-color: rgba(102, 126, 234, 0.5);
    box-shadow:
      0 6px 24px rgba(102, 126, 234, 0.15),
      0 0 0 4px rgba(102, 126, 234, 0.1),
      0 0 0 1px rgba(255, 255, 255, 0.5) inset;
    transform: translateY(-2px);
  }
`;

const TopSection = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 12px;
  min-height: 48px;
`;

const TextInput = styled.textarea`
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  resize: none;
  font-size: 16px;
  line-height: 1.6;
  max-height: 200px;
  min-height: 24px;
  font-family: inherit;
  color: #1f2937;
  padding: 8px 0;
  
  &::placeholder {
    color: #9ca3af;
  }
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: #e5e7eb;
    border-radius: 2px;
  }
`;

const BottomToolbar = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 8px;
  padding-top: 8px;
`;

const ActionButtons = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const IconButton = styled.button<{ isActive?: boolean }>`
  width: 36px;
  height: 36px;
  border: none;
  background: ${props => props.isActive
    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    : 'transparent'};
  color: ${props => props.isActive ? '#fff' : '#909399'};
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  box-shadow: ${props => props.isActive ? '0 4px 10px rgba(102, 126, 234, 0.3)' : 'none'};
  
  @media (max-width: 480px) {
    width: 40px;
    height: 40px;
  }

  &:hover {
    background: ${props => props.isActive
      ? 'linear-gradient(135deg, #5a67d8 0%, #6b46a0 100%)'
      : 'rgba(102, 126, 234, 0.1)'};
    color: ${props => props.isActive ? '#fff' : '#667eea'};
    transform: scale(1.05);
  }

  &:active:not(:disabled) {
    transform: scale(0.95);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const SendButton = styled(({ hasContent, ...props }) => <button {...props} />)<{ hasContent: boolean }>`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  background: ${props => props.hasContent
    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    : '#e5e7eb'};
  color: white;
  box-shadow: ${props => props.hasContent
    ? '0 4px 12px rgba(102, 126, 234, 0.4)'
    : 'none'};
  
  @media (max-width: 480px) {
    width: 40px;
    height: 40px;
  }

  &:hover:not(:disabled) {
    background: linear-gradient(135deg, #5a67d8 0%, #6b46a0 100%);
    box-shadow: 0 6px 16px rgba(102, 126, 234, 0.5);
    transform: scale(1.05);
  }

  &:active:not(:disabled) {
    transform: scale(0.95);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const FileInput = styled.input`
  display: none;
`;

// 文件解析结果容器 - 横向滑动布局
const ParsedFilesWrapper = styled.div`
  display: flex;
  flex-wrap: nowrap;
  gap: 12px;
  padding: 0 0 12px 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
  scrollbar-color: #c0c4cc transparent;
  
  &::-webkit-scrollbar {
    height: 4px;
  }
  
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  
  &::-webkit-scrollbar-thumb {
    background: #c0c4cc;
    border-radius: 2px;
  }
  
  &::-webkit-scrollbar-thumb:hover {
    background: #909399;
  }
`;

const ParsedFileCard = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: #f8f9fa;
  border-radius: 10px;
  border: 1px solid #e9ecef;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  min-width: 220px;
  max-width: 280px;
  flex-shrink: 0;
  
  &:hover {
    background: #e9ecef;
    border-color: #dee2e6;
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }
  
  @media (max-width: 480px) {
    min-width: 180px;
    max-width: 240px;
    padding: 8px 12px;
  }
`;

const FileIcon = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 14px;
  flex-shrink: 0;
`;

const FileDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
`;

const FileName = styled.div`
  font-size: 13px;
  font-weight: 500;
  color: #262626;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const FileSize = styled.div`
  font-size: 11px;
  color: #8c8c8c;
`;

const FileDeleteButton = styled.button`
  background: none;
  border: none;
  color: #c0c4cc;
  cursor: pointer;
  font-size: 16px;
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  flex-shrink: 0;
  
  &:hover {
    background: #ff4d4f;
    color: white;
    transition: all 0.2s ease;
  }
`;

// 转换进度组件
const ProgressContainer = styled.div<{ $status: 'converting' | 'success' | 'error' }>`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: ${props => {
    switch (props.$status) {
      case 'converting': return '#e6f7ff';
      case 'success': return '#f6ffed';
      case 'error': return '#fff2f0';
      default: return '#f5f5f5';
    }
  }};
  border-radius: 8px;
  border: 1px solid ${props => {
    switch (props.$status) {
      case 'converting': return '#91d5ff';
      case 'success': return '#b7eb8f';
      case 'error': return '#ffccc7';
      default: return '#d9d9d9';
    }
  }};
  animation: fadeIn 0.3s ease;
  
  @media (max-width: 480px) {
    padding: 10px 12px;
    gap: 6px;
  }
  
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
`;

const ProgressHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  
  @media (max-width: 480px) {
    flex-wrap: wrap;
    gap: 8px;
  }
`;

const ProgressInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
`;

const ProgressSpinner = styled.div`
  width: 16px;
  height: 16px;
  border: 2px solid #1890ff;
  border-top-color: transparent;
  border-radius: 50%;
  animation: ${spin} 1s linear infinite;
`;

const StatusIcon = styled.span<{ $type: 'success' | 'error' | 'cancelled' }>`
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 12px;
  font-weight: bold;
  color: white;
  background-color: ${props => {
    switch (props.$type) {
      case 'success': return '#52c41a';
      case 'error': return '#ff4d4f';
      case 'cancelled': return '#8c8c8c';
      default: return '#8c8c8c';
    }
  }};
`;

const ProgressFileName = styled.span`
  font-size: 13px;
  font-weight: 500;
  color: #262626;
  
  @media (max-width: 480px) {
    font-size: 12px;
    max-width: 150px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const ProgressStatus = styled.span<{ $status: 'converting' | 'success' | 'error' }>`
  font-size: 12px;
  color: ${props => {
    switch (props.$status) {
      case 'converting': return '#1890ff';
      case 'success': return '#52c41a';
      case 'error': return '#ff4d4f';
      default: return '#999';
    }
  }};
`;

const ProgressBarWrapper = styled.div`
  width: 100%;
  height: 8px;
  background: rgba(0, 0, 0, 0.1);
  border-radius: 4px;
  overflow: hidden;
  position: relative;
`;

const ProgressBarFill = styled.div<{ $progress: number; $status: 'converting' | 'success' | 'error' }>`
  height: 100%;
  background: ${props => {
    switch (props.$status) {
      case 'converting': return 'linear-gradient(90deg, #1890ff 0%, #36cfc9 100%)';
      case 'success': return 'linear-gradient(90deg, #52c41a 0%, #95de64 100%)';
      case 'error': return 'linear-gradient(90deg, #ff4d4f 0%, #ff7875 100%)';
      default: return '#d9d9d9';
    }
  }};
  width: ${props => props.$progress}%;
  transition: width 0.3s ease;
  border-radius: 4px;
  position: relative;
  overflow: hidden;
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.3),
      transparent
    );
    animation: shimmer ${props => props.$status === 'converting' ? '1.5s infinite' : 'none'};
  }
  
  @keyframes shimmer {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(100%);
    }
  }
`;

const ProgressDetails = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: #8c8c8c;
`;

const ProgressActions = styled.div`
  display: flex;
  gap: 8px;
`;

const ActionButton = styled.button<{ $type: 'cancel' | 'retry' | 'preview' }>`
  padding: 4px 12px;
  border-radius: 4px;
  border: none;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: ${props => {
    switch (props.$type) {
      case 'cancel': return '#ff4d4f';
      case 'retry': return '#1890ff';
      case 'preview': return '#52c41a';
      default: return '#d9d9d9';
    }
  }};
  color: white;
  
  @media (max-width: 480px) {
    padding: 6px 14px;
    font-size: 13px;
    min-width: 50px;
  }
  
  &:hover {
    opacity: 0.9;
    transform: translateY(-1px);
  }
  
  &:active {
    transform: translateY(0);
  }
`;

// 预览模态框 - 使用 Portal 渲染到 body 以避免层叠上下文问题
const PreviewModal = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999 !important;
  animation: fadeIn 0.2s ease;
  
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
`;

const PreviewContent = styled.div`
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 800px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  position: relative;
  z-index: 100000 !important;
  
  @media (max-width: 768px) {
    width: 95%;
    max-height: 85vh;
  }
  
  @media (max-width: 480px) {
    width: 98%;
    border-radius: 8px;
    max-height: 90vh;
  }
`;

const PreviewHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f0;
`;

const PreviewTitle = styled.h3`
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #262626;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  
  &:hover {
    background: #f5f5f5;
    color: #333;
  }
`;

const PreviewBody = styled.div`
  flex: 1;
  padding: 20px;
  overflow: auto;
`;

const PreviewTextArea = styled.textarea`
  width: 100%;
  height: 400px;
  border: 1px solid #d9d9d9;
  border-radius: 8px;
  padding: 12px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.6;
  resize: vertical;
  outline: none;
  
  @media (max-width: 768px) {
    height: 300px;
    font-size: 13px;
  }
  
  @media (max-width: 480px) {
    height: 250px;
    font-size: 13px;
    padding: 10px;
  }
  
  &:focus {
    border-color: #1890ff;
    box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
  }
`;

const PreviewFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #f0f0f0;
`;

const PrimaryButton = styled.button`
  padding: 8px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
  }
  
  &:active {
    transform: translateY(0);
  }
`;

const SecondaryButton = styled.button`
  padding: 8px 20px;
  background: #f5f5f5;
  color: #666;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    background: #fafafa;
    border-color: #999;
  }
`;

const DangerButton = styled.button`
  padding: 8px 20px;
  background: #ff4d4f;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    background: #ff7875;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(255, 77, 79, 0.3);
  }
`;

// 附件预览组件
const AttachmentPreview = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #f5f5f5;
  border-radius: 8px;
  font-size: 13px;
  color: #595959;
  animation: slideIn 0.3s ease;
  
  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

const AttachmentRemove = styled.button`
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  font-size: 18px;
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
  
  &:hover {
    background: #ff4d4f;
    color: white;
    transform: scale(1.1);
  }
`;

// 错误提示组件
const ErrorTooltip = styled.div`
  background: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 12px;
  color: #ff4d4f;
  margin-top: 4px;
  animation: shake 0.3s ease;
  
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-5px); }
    75% { transform: translateX(5px); }
  }
`;

// 文件类型提示
const FileTypeTip = styled.div`
  font-size: 11px;
  color: #8c8c8c;
  margin-top: 4px;
  line-height: 1.4;
`;

const FileTypeGroup = styled.div`
  margin-bottom: 4px;
`;

const FileTypeLabel = styled.span`
  font-weight: 500;
  color: #595959;
`;

const FileTypeList = styled.span`
  color: #8c8c8c;
`;

// ==================== 类型定义 ====================

interface ConversionProgress {
  id: string;
  fileName: string;
  fileSize: number;
  status: 'converting' | 'success' | 'error' | 'cancelled';
  progress: number;
  stage?: 'parsing' | 'converting' | 'generating';
  message?: string;
  error?: string;
  estimatedTime?: number;
  markdown?: string;
  startTime: number;
}

interface ParsedFileInfo {
  id: string;
  fileName: string;
  fileSize: string;
  content: string;
  conversionId: string;
}

interface PreviewState {
  visible: boolean;
  fileId: string;
  fileName: string;
  content: string;
  isEditing: boolean;
}

interface InputAreaProps {
  placeholder?: string;
}

// ==================== 辅助函数 ====================

const formatFileSize = (size: number): string => {
  if (!size || isNaN(size)) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const formatTime = (seconds: number): string => {
  if (seconds < 60) return `${Math.round(seconds)}秒`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}分${secs}秒`;
};

const getStageText = (stage?: 'parsing' | 'converting' | 'generating'): string => {
  switch (stage) {
    case 'parsing': return '解析文件中...';
    case 'converting': return '转换为 Markdown...';
    case 'generating': return '生成最终结果...';
    default: return '处理中...';
  }
};

const getErrorTitle = (error?: string): string => {
  if (!error) return '转换失败';
  if (error.includes('不支持') || error.includes('format')) return '格式不支持';
  if (error.includes('损坏') || error.includes('corrupt')) return '文件已损坏';
  if (error.includes('超时') || error.includes('timeout')) return '转换超时';
  if (error.includes('网络') || error.includes('network')) return '网络错误';
  return '转换失败';
};

const getErrorSolution = (error?: string): string => {
  if (!error) return '请重试或联系管理员';
  if (error.includes('不支持') || error.includes('format')) {
    return '该文件格式暂不支持，请转换为 PDF、Word、Excel 等常见格式后再试';
  }
  if (error.includes('损坏') || error.includes('corrupt')) {
    return '文件可能已损坏，请重新上传完整文件';
  }
  if (error.includes('超时') || error.includes('timeout')) {
    return '文件较大导致超时，请稍后重试或尝试压缩文件';
  }
  if (error.includes('网络') || error.includes('network')) {
    return '请检查网络连接后重试';
  }
  return '请稍后重试或联系管理员';
};

// ==================== 进度显示子组件（使用 React.memo 优化） ====================

interface ProgressItemProps {
  progress: ConversionProgress;
  onCancel: (id: string) => void;
  onRetry: (id: string, fileName: string) => void;
  onClear?: (id: string) => void;
}

const ProgressItem = memo<ProgressItemProps>(({ progress, onCancel, onRetry, onClear }) => {
  return (
    <ProgressContainer key={progress.id} $status={progress.status}>
      <ProgressHeader>
        <ProgressInfo>
          {progress.status === 'converting' && <ProgressSpinner />}
          {progress.status === 'success' && <StatusIcon $type="success">✓</StatusIcon>}
          {progress.status === 'error' && <StatusIcon $type="error">!</StatusIcon>}
          {progress.status === 'cancelled' && <StatusIcon $type="cancelled">◌</StatusIcon>}
          <ProgressFileName>{progress.fileName}</ProgressFileName>
          <ProgressStatus $status={progress.status}>
            {progress.status === 'converting' && getStageText(progress.stage)}
            {progress.status === 'success' && '转换完成'}
            {progress.status === 'error' && getErrorTitle(progress.error)}
            {progress.status === 'cancelled' && '已取消'}
          </ProgressStatus>
        </ProgressInfo>
        <ProgressActions>
          {progress.status === 'converting' && (
            <ActionButton 
              $type="cancel" 
              onClick={() => onCancel(progress.id)}
            >
              取消
            </ActionButton>
          )}
          {progress.status === 'error' && (
            <>
              <ActionButton 
                $type="retry" 
                onClick={() => onRetry(progress.id, progress.fileName)}
              >
                重试
              </ActionButton>
              <ActionButton 
                $type="cancel" 
                onClick={() => onClear?.(progress.id)}
                style={{ marginLeft: '8px' }}
              >
                ✕
              </ActionButton>
            </>
          )}
        </ProgressActions>
      </ProgressHeader>
      
      {(progress.status === 'converting' || progress.status === 'success') && (
        <ProgressBarWrapper>
          <ProgressBarFill 
            $progress={progress.progress} 
            $status={progress.status}
          />
        </ProgressBarWrapper>
      )}
      
      <ProgressDetails>
        <span>{formatFileSize(progress.fileSize)}</span>
        {progress.status === 'converting' && progress.estimatedTime && (
          <span>预计剩余：{formatTime(progress.estimatedTime)}</span>
        )}
        {progress.status === 'error' && (
          <span>{getErrorSolution(progress.error)}</span>
        )}
      </ProgressDetails>
    </ProgressContainer>
  );
});

ProgressItem.displayName = 'ProgressItem';

// ==================== 主组件 ====================

const InputArea: React.FC<InputAreaProps> = ({ 
  placeholder = '输入消息...' 
}) => {
  const dispatch = useDispatch()
  const inputValue = useSelector(selectInputValue)
  const isLoading = useSelector(selectIsLoading)
  const currentConversation = useSelector(selectCurrentConversation) as Conversation | null
  const [attachments, setAttachments] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<Attachment[]>([]);
  const [isComposing, setIsComposing] = useState(false);
  const [conversionProgress, setConversionProgress] = useState<ConversionProgress[]>([]);
  const [parsedFileInfo, setParsedFileInfo] = useState<ParsedFileInfo[]>([]);
  // 保存文件引用以便重试使用
  const fileReferencesRef = useRef<Map<string, File>>(new Map());
  const [preview, setPreview] = useState<PreviewState>({
    visible: false,
    fileId: '',
    fileName: '',
    content: '',
    isEditing: false
  });
  const textInputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const conversionTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const hasContent = inputValue.trim().length > 0 || attachments.length > 0 || parsedFileInfo.length > 0
  const platform = useReduxSelector((s: RootState) => s.chat.platform)
  const platformConfig = useReduxSelector((s: RootState) => s.chat.platformConfig)

  // 清理转换定时器
  useEffect(() => {
    return () => {
      conversionTimersRef.current.forEach((timer) => {
        clearInterval(timer);
      });
      conversionTimersRef.current.clear();
    };
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    dispatch(setInputValue(e.target.value));
    
    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
  }, [dispatch]);

  // 模拟转换进度（使用节流优化）
  const simulateConversionProgress = useCallback((conversionId: string) => {
    // 清除旧的定时器
    const oldTimer = conversionTimersRef.current.get(conversionId);
    if (oldTimer) {
      clearInterval(oldTimer);
      conversionTimersRef.current.delete(conversionId);
    }
    
    const timer = setInterval(() => {
      setConversionProgress(prev => {
        const conversion = prev.find(c => c.id === conversionId);
        if (!conversion || conversion.status !== 'converting') {
          clearInterval(timer);
          return prev;
        }

        const elapsed = Date.now() - conversion.startTime;
        // 降低更新频率，每 200ms 更新一次
        const progress = Math.min(95, Math.floor(elapsed / 200));
        const remaining = Math.max(0, Math.floor((100 - progress) * 0.5));
        
        let stage: 'parsing' | 'converting' | 'generating' | undefined = undefined;
        if (progress < 30) stage = 'parsing';
        else if (progress < 80) stage = 'converting';
        else stage = 'generating';

        // 只在进度变化时更新，避免不必要的重新渲染
        if (progress === conversion.progress) {
          return prev;
        }

        return prev.map(c => 
          c.id === conversionId 
            ? { 
                ...c, 
                progress, 
                estimatedTime: remaining,
                stage 
              } 
            : c
        );
      });
    }, 200);

    conversionTimersRef.current.set(conversionId, timer);
  }, []);

  const handleSend = useCallback(async () => {
    // 如果正在加载，则中止对话
    if (isLoading) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      dispatch(setLoading(false));
      return;
    }

    // 如果没有内容，不发送
    if (!hasContent) return;

    try {
      // 立即设置加载状态，防止重复点击
      dispatch(setLoading(true));
      
      let conv = currentConversation
      let isNewConversation = false;
      if (!conv) {
        // 创建新的对话，使用 UUID 格式的 ID
        let newTitle = '';
        if (parsedFileInfo.length > 0) {
          if (parsedFileInfo.length === 1) {
            newTitle = parsedFileInfo[0].fileName;
          } else {
            newTitle = `多文件对话 (${parsedFileInfo.length}个文件)`;
          }
        } else {
          newTitle = inputValue.trim().substring(0, 20) + (inputValue.trim().length > 20 ? '...' : '');
        }
        conv = {
          id: crypto.randomUUID(),
          title: newTitle,
          messageCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
        dispatch(addConversation(conv))
        // 将新创建的对话设置为当前对话
        dispatch(setCurrentConversation(conv))
        isNewConversation = true;
      }

      const builtAttachments: Attachment[] = []
      if (attachments.length > 0 || uploadedFiles.length > 0) {
        // 初始化文件转换状态
        const initialProgress: ConversionProgress[] = [];
        
        // 处理本地附件（未上传到 Dify 的文件）
        for (const file of attachments) {
          const conversionId = `conv-${crypto.randomUUID()}`;
          initialProgress.push({
            id: conversionId,
            fileName: file.name,
            fileSize: file.size,
            status: 'converting',
            progress: 0,
            message: '正在转换...',
            startTime: Date.now()
          });
          
          let processedFile = file
          if (file.type.startsWith('image/')) {
            processedFile = await compressImage(file, { maxWidth: 800, maxHeight: 800, quality: 0.8 })
          } else {
            const maxSize = 10 * 1024 * 1024
            if (file.size > maxSize) {
              processedFile = await compressFile(file, { maxSize })
            }
          }
          builtAttachments.push({
            id: 'att-' + Math.random().toString(36).slice(2),
            name: processedFile.name,
            type: processedFile.type,
            size: processedFile.size,
            url: URL.createObjectURL(processedFile),
          })
          
          // 保存文件引用以便重试使用（在转换开始前保存）
          fileReferencesRef.current.set(conversionId, processedFile);
          
          // 启动进度模拟
          simulateConversionProgress(conversionId);
        }
        
        // 处理已上传到 Dify 的文件
        for (const uploadedFile of uploadedFiles) {
          const conversionId = `conv-${crypto.randomUUID()}`;
          initialProgress.push({
            id: conversionId,
            fileName: uploadedFile.name,
            fileSize: uploadedFile.size,
            status: 'converting',
            progress: 0,
            message: '正在处理...',
            startTime: Date.now()
          });
          
          builtAttachments.push({
            ...uploadedFile,
            url: uploadedFile.url || '',
          })
          
          // 启动进度模拟
          simulateConversionProgress(conversionId);
        }
        
        // 设置转换进度状态
        setConversionProgress(initialProgress);
        
        setAttachments([])
        setUploadedFiles([])
      }

      // 使用更可靠的唯一 ID 生成方式
      const msgId = 'msg-' + crypto.randomUUID();
      const msg: Message = {
        id: msgId,
        type: 'user',
        content: inputValue.trim(),
        timestamp: new Date(),
        status: 'sending',
        attachments: builtAttachments,
        metadata: parsedFileInfo.length > 0 ? { fileContext: parsedFileInfo.map(f => ({ fileName: f.fileName, fileSize: f.fileSize })) } : undefined
      }
      dispatch(addMessage({ conversationId: conv.id, message: msg }))
      
      // 创建新的 AbortController
      abortControllerRef.current = new AbortController();
      
      // 创建空的助手消息用于流式更新，使用可靠的唯一 ID
      const assistantMsgId = 'msg-' + crypto.randomUUID();
      const assistantMsg: Message = {
        id: assistantMsgId,
        type: 'assistant',
        content: '',
        timestamp: new Date(),
        status: 'sending'
      }
      dispatch(addMessage({ conversationId: conv.id, message: assistantMsg }))
      
      try {
        if (!platformConfig?.assistantId) {
           if (!platformConfig?.baseUrl || !platformConfig?.apiKey) {
              throw new Error('未选择助手或配置平台连接信息')
           }
        }
        
        const conversationIdToSend = conv.id

        let fullAnswer = ''
        
        const filesToSend = [];
        
        for (const attachment of builtAttachments) {
          if (attachment.difyFileId) {
            filesToSend.push({
              type: attachment.type.split('/')[0] || 'document',
              transfer_method: 'local_file',
              upload_file_id: attachment.difyFileId
            });
          } else if (attachment.url) {
            filesToSend.push({
              type: attachment.type.split('/')[0] || 'document',
              transfer_method: 'remote_url',
              url: attachment.url
            });
          }
        }

        // 将用户输入和转换后的文件内容合并
        let combinedContent = inputValue.trim();
        if (parsedFileInfo.length > 0) {
          const allFileContents = parsedFileInfo.map(f => f.content).join('\n\n---\n');
          combinedContent = `${inputValue.trim()}\n\n---\n**文件内容**\n\n${allFileContents}\n---`;
        }

        await sendMessageStream({
          assistant_id: platformConfig.assistantId,
          platform: platform as any,
          baseUrl: String(platformConfig?.baseUrl || ''),
          apiKey: String(platformConfig?.apiKey || ''),
          userIdentifier: platformConfig?.userIdentifier,
          conversation_id: conversationIdToSend,
          content: combinedContent,
          files: filesToSend,
          signal: abortControllerRef.current.signal,
          onMessage: (chunk) => {
            fullAnswer += chunk
            
            // 每次更新消息内容时，都调用 parseThinkingContent 函数解析思考内容
            const { thinking, content } = parseThinkingContent(fullAnswer);
            
            // 更新消息的 content 和 metadata
            dispatch(updateMessage({ 
              conversationId: conv.id,
              messageId: assistantMsgId, 
              updates: { 
                content: content,
                metadata: thinking ? { thinking: [thinking] } : undefined
              } 
            }))
          },
          onComplete: (data) => {
            // 如果服务器返回了新的 conversation_id，更新本地对话和消息
            if (data.conversation_id && data.conversation_id !== conv.id) {
              const oldConvId = conv.id;
              const newConvId = data.conversation_id;
              // 获取当前消息列表
              const currentMessages = messagesMap?.[platformConfig?.assistantId]?.[oldConvId] || [];
              // 删除旧的临时对话（同时会删除关联的消息）
              dispatch({ type: 'chat/deleteConversation', payload: oldConvId });
              // 创建新的对话，使用服务器的 ID
              const updatedConv = {
                ...conv,
                id: newConvId,
              };
              // 添加新对话
              dispatch({ type: 'chat/addConversation', payload: updatedConv });
              // 将消息移到新的对话 ID 下
              currentMessages.forEach((m: Message) => {
                dispatch({ type: 'chat/addMessage', payload: { conversationId: newConvId, message: m } });
              });
              // 设置为当前对话
              dispatch(setCurrentConversation(updatedConv));
            } else {
              dispatch(updateMessage({ conversationId: conv.id, messageId: assistantMsgId, updates: { status: 'sent' } }))
              dispatch(updateMessage({ conversationId: conv.id, messageId: msg.id, updates: { status: 'sent' } }))
            }
            
            // 重置加载状态 - 重要！确保按钮恢复为发送状态
            dispatch(setLoading(false));
            
            // 清除中止控制器
            if (abortControllerRef.current) {
              abortControllerRef.current = null;
            }
            
            // 更新转换状态为成功
            setConversionProgress(prev => {
              const updated = prev.map(p => ({
                ...p,
                status: 'success' as const,
                progress: 100,
                message: '转换完成'
              }));
              
              // 3 秒后清除成功的转换
              setTimeout(() => {
                setConversionProgress(current => current.filter(p => p.status !== 'success'));
              }, 3000);
              
              return updated;
            });
            
            if (isNewConversation) {
              dispatch(updateConversation({ 
                id: conv.id, 
                updates: { 
                  messageCount: 1,
                  updatedAt: new Date()
                } 
              }));
            } else {
              dispatch(updateConversation({ 
                id: conv.id, 
                updates: { 
                  messageCount: (conv.messageCount || 0) + 1,
                  updatedAt: new Date()
                } 
              }));
            }
          },
          onError: (err) => {
             const errorMsg = err.message || '连接失败，请检查平台配置或网络连接'
             dispatch(updateMessage({ 
               conversationId: conv.id, 
               messageId: assistantMsgId, 
               updates: { 
                 content: errorMsg, 
                 status: 'error' 
               } 
             }))
             dispatch(updateMessage({ conversationId: conv.id, messageId: msg.id, updates: { status: 'sent' } }))
             
             // 重置加载状态 - 重要！确保按钮恢复为发送状态
             dispatch(setLoading(false));
             
             // 清除中止控制器
             if (abortControllerRef.current) {
               abortControllerRef.current = null;
             }
             
             // 更新转换状态为错误
             setConversionProgress(prev => prev.map(p => ({
               ...p,
               status: 'error',
               message: '转换失败',
               error: errorMsg
             })));
          }
        })

      } catch (e) {
        const errorMsg = (e as any)?.message || '发送失败'
        dispatch(updateMessage({ 
          conversationId: conv.id, 
          messageId: assistantMsgId, 
          updates: { 
            content: errorMsg, 
            status: 'error' 
          } 
        }))
        dispatch(updateMessage({ conversationId: conv.id, messageId: msg.id, updates: { status: 'sent' } }))
        
        // 重置加载状态
        dispatch(setLoading(false));
        
        // 清除中止控制器
        if (abortControllerRef.current) {
          abortControllerRef.current = null;
        }
        
        // 更新转换状态为错误
        setConversionProgress(prev => prev.map(p => ({
          ...p,
          status: 'error',
          message: '转换失败',
          error: errorMsg
        })));
      }

      dispatch(setInputValue(''));
      setParsedFileInfo([]);
      // 清理文件引用
      fileReferencesRef.current.clear();
    } catch (error) {
      console.error('发送消息失败:', error);
    }
  }, [hasContent, isLoading, attachments, inputValue, dispatch, currentConversation, platform, platformConfig, parsedFileInfo, simulateConversionProgress])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend, isComposing]);

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      const maxSize = 50 * 1024 * 1024; // 50MB
      if (file.size > maxSize) {
        alert(`文件 "${file.name}" 超过 50MB 限制`);
        return false;
      }
      return true;
    });

    if (validFiles.length > 0) {
      const maxFiles = 5;
      const filesToProcess = validFiles.slice(0, maxFiles);
      
      if (validFiles.length > maxFiles) {
        alert(`一次最多只能上传${maxFiles}个文件，已自动选择前${maxFiles}个文件`);
      }

      for (const file of filesToProcess) {
        const fileId = crypto.randomUUID();
        const conversionId = `conv-${fileId}`;
        
        // 检查是否是 Dify 平台且是图片文件
        if (platform === 'dify' && file.type.startsWith('image/')) {
          try {
            dispatch(setLoading(true));
            
            const uploadResult = await uploadFileToDify(file, platformConfig.assistantId || '');
            
            const attachment: Attachment = {
              id: uploadResult.id,
              name: uploadResult.name,
              type: uploadResult.mime_type,
              size: uploadResult.size,
              url: uploadResult.url || '',
              difyFileId: uploadResult.id,
              extension: uploadResult.extension
            };
            
            setAttachments(prev => [...prev, file]);
            setUploadedFiles(prev => [...prev, attachment]);
            
          } catch (error) {
            console.error('文件上传到 Dify 失败:', error);
            alert(`文件上传失败：${error instanceof Error ? error.message : '未知错误'}`);
          } finally {
            dispatch(setLoading(false));
          }
        } else {
          // 初始化转换进度
          setConversionProgress(prev => [...prev, {
            id: conversionId,
            fileName: file.name,
            fileSize: file.size,
            status: 'converting',
            progress: 0,
            message: '正在转换为 Markdown...',
            startTime: Date.now()
          }]);
          
          // 启动进度模拟
          simulateConversionProgress(conversionId);
          
          try {
            const { markdown, title } = await convertFileToMarkdown(file);
            
            // 清除定时器
            const timer = conversionTimersRef.current.get(conversionId);
            if (timer) {
              clearInterval(timer);
              conversionTimersRef.current.delete(conversionId);
            }
            
            const fileContent = `**文件内容：${title}**

${markdown}`;
            
            // 保存文件引用以便重试使用
            fileReferencesRef.current.set(conversionId, file);
            
            setParsedFileInfo(prev => [...prev, {
              id: fileId,
              fileName: file.name,
              fileSize: formatFileSize(file.size),
              content: fileContent,
              conversionId
            }]);
            
            // 更新转换状态为成功
            setConversionProgress(prev => prev.map(p => 
              p.id === conversionId 
                ? { ...p, status: 'success', progress: 100, message: '转换完成' } 
                : p
            ));
            
            // 3 秒后只移除进度条，保留 parsedFileInfo
            setTimeout(() => {
              setConversionProgress(prev => prev.filter(p => p.id !== conversionId));
            }, 3000);
            
          } catch (error) {
            console.error('文件转换失败:', error);
            
            // 清除定时器
            const timer = conversionTimersRef.current.get(conversionId);
            if (timer) {
              clearInterval(timer);
              conversionTimersRef.current.delete(conversionId);
            }
            
            // 更新转换状态为错误
            setConversionProgress(prev => prev.map(p => 
              p.id === conversionId 
                ? { 
                    ...p, 
                    status: 'error', 
                    message: getErrorTitle((error as Error).message),
                    error: (error as Error).message
                  } 
                : p
            ));
          }
        }
      }
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [platform, platformConfig.assistantId, dispatch, simulateConversionProgress]);

  const removeAttachment = useCallback((index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleClearParsedFile = useCallback((fileId: string) => {
    const fileInfo = parsedFileInfo.find(f => f.id === fileId);
    if (fileInfo) {
      setParsedFileInfo(prev => prev.filter(f => f.id !== fileId));
    }
  }, [parsedFileInfo]);

  // 清除转换进度（用于错误状态的清理）
  const handleClearProgress = useCallback((conversionId: string) => {
    // 清除文件引用
    fileReferencesRef.current.delete(conversionId);
    
    // 立即移除进度项
    setConversionProgress(prev => prev.filter(p => p.id !== conversionId));
  }, []);

  // 取消转换
  const handleCancelConversion = useCallback((conversionId: string) => {
    // 清除定时器
    const timer = conversionTimersRef.current.get(conversionId);
    if (timer) {
      clearInterval(timer);
      conversionTimersRef.current.delete(conversionId);
    }
    
    // 更新状态为已取消
    setConversionProgress(prev => prev.map(p => 
      p.id === conversionId 
        ? { ...p, status: 'cancelled', progress: 0, message: '已取消' } 
        : p
    ));
    
    // 清理文件引用
    fileReferencesRef.current.delete(conversionId);
    
    // 立即移除
    setTimeout(() => {
      setConversionProgress(prev => prev.filter(p => p.id !== conversionId));
    }, 1000);
  }, []);

  // 重试转换
  const handleRetryConversion = useCallback(async (conversionId: string, fileName: string) => {
    // 从保存的引用中获取文件
    const file = fileReferencesRef.current.get(conversionId);
    if (!file) {
      console.error('找不到文件引用，无法重试');
      setConversionProgress(prev => prev.map(p => 
        p.id === conversionId 
          ? { ...p, status: 'error', message: '找不到文件，请重新上传' } 
          : p
      ));
      return;
    }
    
    // 重置进度
    setConversionProgress(prev => prev.map(p => 
      p.id === conversionId 
        ? { 
            ...p, 
            status: 'converting', 
            progress: 0, 
            message: '正在重试...',
            error: undefined,
            startTime: Date.now()
          } 
        : p
    ));
    
    // 重新启动进度模拟
    simulateConversionProgress(conversionId);
    
    try {
      // 真正重新转换文件
      const { markdown, title } = await convertFileToMarkdown(file);
      
      // 清除定时器
      const timer = conversionTimersRef.current.get(conversionId);
      if (timer) {
        clearInterval(timer);
        conversionTimersRef.current.delete(conversionId);
      }
      
      const fileContent = `**文件内容：${title}**

${markdown}`;
      const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // 更新 parsedFileInfo
      setParsedFileInfo(prev => {
        // 移除旧的转换结果（如果有）
        const filtered = prev.filter(f => f.conversionId !== conversionId);
        return [...filtered, {
          id: fileId,
          fileName: file.name,
          fileSize: formatFileSize(file.size),
          content: fileContent,
          conversionId
        }];
      });
      
      setConversionProgress(prev => prev.map(p => 
        p.id === conversionId 
          ? { ...p, status: 'success', progress: 100, message: '转换完成' } 
          : p
      ));
      
      // 3 秒后只移除进度条
      setTimeout(() => {
        setConversionProgress(prev => prev.filter(p => p.id !== conversionId));
      }, 3000);
    } catch (error) {
      console.error('重试转换失败:', error);
      
      // 清除定时器
      const timer = conversionTimersRef.current.get(conversionId);
      if (timer) {
        clearInterval(timer);
        conversionTimersRef.current.delete(conversionId);
      }
      
      setConversionProgress(prev => prev.map(p => 
        p.id === conversionId 
          ? { 
              ...p, 
              status: 'error', 
              message: getErrorTitle((error as Error).message),
              error: (error as Error).message
            } 
          : p
      ));
    }
  }, [simulateConversionProgress]);

  // 打开预览
  const handleOpenPreview = useCallback((fileId: string) => {
    const fileInfo = parsedFileInfo.find(f => f.id === fileId);
    if (fileInfo) {
      setPreview({
        visible: true,
        fileId: fileInfo.id,
        fileName: fileInfo.fileName,
        content: fileInfo.content,
        isEditing: false
      });
    }
  }, [parsedFileInfo]);

  // 关闭预览
  const handleClosePreview = useCallback(() => {
    setPreview(prev => ({ ...prev, visible: false }));
  }, []);

  // 保存预览编辑
  const handleSavePreview = useCallback(() => {
    setPreview(prev => {
      if (!prev.visible) return prev;
      
      setParsedFileInfo(files => 
        files.map(f => 
          f.id === prev.fileId 
            ? { ...f, content: prev.content } 
            : f
        )
      );
      
      return { ...prev, isEditing: false, visible: false };
    });
  }, []);

  // 删除已转换的文件
  const handleDeleteConvertedFile = useCallback(() => {
    setPreview(prev => {
      if (!prev.visible) return prev;
      
      setParsedFileInfo(files => files.filter(f => f.id !== prev.fileId));
      
      return { ...prev, visible: false };
    });
  }, []);

  const handleCompositionStart = useCallback(() => {
    setIsComposing(true);
  }, []);

  const handleCompositionEnd = useCallback(() => {
    setIsComposing(false);
  }, []);

  return (
    <InputAreaContainer>
      <InputWrapper>
        {/* 转换进度显示 */}
        {conversionProgress.length > 0 && (
          <div style={{ padding: '0 0 12px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {conversionProgress.map((progress) => (
              <ProgressItem
                key={progress.id}
                progress={progress}
                onCancel={handleCancelConversion}
                onRetry={handleRetryConversion}
                onClear={handleClearProgress}
              />
            ))}
          </div>
        )}
        
        {/* 文件解析结果显示 */}
        {/* 文件解析结果显示 - 紧凑卡片式布局 */}
        {parsedFileInfo.length > 0 && (
          <ParsedFilesWrapper>
            {parsedFileInfo.map((fileInfo) => (
              <ParsedFileCard 
                key={fileInfo.id}
                onClick={() => handleOpenPreview(fileInfo.id)}
                title="点击预览文件内容"
              >
                <FileIcon>
                  📄
                </FileIcon>
                <FileDetails>
                  <FileName>{fileInfo.fileName}</FileName>
                  <FileSize>{formatFileSize(fileInfo.fileSize)}</FileSize>
                </FileDetails>
                <FileDeleteButton 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClearParsedFile(fileInfo.id);
                  }}
                  title="删除文件"
                >
                  ×
                </FileDeleteButton>
              </ParsedFileCard>
            ))}
          </ParsedFilesWrapper>
        )}
        
        {attachments.length > 0 && (
          <div style={{ padding: '0 0 8px 0', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {attachments.map((file, index) => (
              <AttachmentPreview key={index}>
                <span>📎 {file.name}</span>
                <AttachmentRemove onClick={() => removeAttachment(index)}>×</AttachmentRemove>
              </AttachmentPreview>
            ))}
          </div>
        )}
        
        <TopSection>
          <TextInput
            ref={textInputRef}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            placeholder={placeholder}
            rows={1}
            disabled={isLoading}
          />
        </TopSection>

        <BottomToolbar>
          <ActionButtons>
            <IconButton
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              title="添加附件"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
                <path d="M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5c0-1.38 1.12-2.5 2.5-2.5s2.5 1.12 2.5 2.5v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z"/>
              </svg>
            </IconButton>
            
            <SendButton
              onClick={handleSend}
              hasContent={hasContent || isLoading}
              disabled={!hasContent && !isLoading}
              title={isLoading ? '中止对话' : (hasContent ? '发送消息' : '请输入消息')}
            >
              {isLoading ? (
                <>
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                    <rect x="6" y="6" width="12" height="12" rx="2"/>
                  </svg>
                </>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                </svg>
              )}
            </SendButton>
          </ActionButtons>
        </BottomToolbar>
      </InputWrapper>
      
      <FileInput
        ref={fileInputRef}
        type="file"
        multiple
        accept=".txt,.md,.docx,.doc,.pptx,.ppt,.xlsx,.xls,.pdf"
        onChange={handleFileSelect}
      />
      
      {/* 预览模态框 - 使用 Portal 渲染到 body 以避免层叠上下文问题 */}
      {preview.visible && ReactDOM.createPortal(
        <PreviewModal onClick={handleClosePreview}>
          <PreviewContent onClick={e => e.stopPropagation()}>
            <PreviewHeader>
              <PreviewTitle>📄 {preview.fileName}</PreviewTitle>
              <CloseButton onClick={handleClosePreview}>×</CloseButton>
            </PreviewHeader>
            <PreviewBody>
              {preview.isEditing ? (
                <PreviewTextArea
                  value={preview.content}
                  onChange={e => setPreview(prev => ({ ...prev, content: e.target.value }))}
                />
              ) : (
                <div style={{ 
                  whiteSpace: 'pre-wrap', 
                  fontFamily: 'inherit', 
                  fontSize: '14px', 
                  lineHeight: '1.6',
                  color: '#262626'
                }}>
                  {preview.content}
                </div>
              )}
            </PreviewBody>
            <PreviewFooter>
              {!preview.isEditing ? (
                <>
                  <SecondaryButton onClick={() => setPreview(prev => ({ ...prev, isEditing: true }))}>
                    编辑
                  </SecondaryButton>
                  <DangerButton onClick={handleDeleteConvertedFile}>
                    删除
                  </DangerButton>
                  <PrimaryButton onClick={handleSavePreview}>
                    完成
                  </PrimaryButton>
                </>
              ) : (
                <>
                  <SecondaryButton onClick={() => setPreview(prev => ({ ...prev, isEditing: false }))}>
                    取消
                  </SecondaryButton>
                  <PrimaryButton onClick={handleSavePreview}>
                    保存
                  </PrimaryButton>
                </>
              )}
            </PreviewFooter>
          </PreviewContent>
        </PreviewModal>,
        document.body
      )}
      
    </InputAreaContainer>
  );
};

export default InputArea;
