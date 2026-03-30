/**
 * @file SingleFileAttachment.tsx
 * @description 单个文件附件组件，用于在聊天消息中显示单个文件
 * 
 * @component SingleFileAttachment
 * @purpose 提供单个文件的预览和下载功能
 * 
 * @features
 * - 文件信息展示：显示文件名、大小和类型
 * - 下载功能：支持点击下载文件
 * - 文件图标：根据文件类型显示对应的图标
 * - 响应式设计：自适应容器大小
 * 
 * @dependencies
 * - React: 基础React库
 * - styled-components: CSS-in-JS样式库
 * 
 * @usage
 * ```tsx
 * <SingleFileAttachment 
 *   fileName="document.pdf" 
 *   fileSize={1024000} 
 *   fileUrl="https://example.com/document.pdf" 
 *   fileType="application/pdf" 
 * />
 * ```
 */

import React from 'react';
import styled from 'styled-components';

const AttachmentContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  background-color: #f5f7fa;
  border: 1px solid #e4e7ed;
  cursor: pointer;
  transition: all 0.2s ease;
  max-width: 100%;
  text-decoration: none;

  &:hover {
    background-color: #e6f7ff;
    border-color: #91d5ff;
  }
`;

const FileIconContainer = styled.div<{ $fileType: string }>`
  width: 40px;
  height: 40px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
  background-color: ${props => {
    const type = props.$fileType.toLowerCase();
    if (type.startsWith('image/')) return '#47c9a2';
    if (type.startsWith('application/pdf')) return '#fa8c16';
    if (type.startsWith('application/msword') || type.startsWith('application/vnd.openxmlformats-officedocument.wordprocessingml')) return '#1890ff';
    if (type.startsWith('application/vnd.ms-excel') || type.startsWith('application/vnd.openxmlformats-officedocument.spreadsheetml')) return '#52c41a';
    if (type.startsWith('application/vnd.ms-powerpoint') || type.startsWith('application/vnd.openxmlformats-officedocument.presentationml')) return '#faad14';
    if (type.startsWith('text/')) return '#722ed1';
    if (type.startsWith('audio/')) return '#eb2f96';
    if (type.startsWith('video/')) return '#f5222d';
    return '#8c8c8c';
  }};
`;

const FileInfoContainer = styled.div`
  flex: 1;
  min-width: 0;
`;

const FileName = styled.div`
  font-size: 14px;
  font-weight: 500;
  color: #262626;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const FileDetails = styled.div`
  font-size: 12px;
  color: #8c8c8c;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const DownloadIcon = styled.div`
  color: #1890ff;
  font-size: 16px;
  margin-left: 4px;
`;

// 工具函数：格式化文件大小
const formatFileSize = (size: number): string => {
  if (!size) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let unitIndex = 0;
  let currentSize = size;
  while (currentSize >= 1024 && unitIndex < units.length - 1) {
    currentSize /= 1024;
    unitIndex++;
  }
  return `${currentSize.toFixed(1)} ${units[unitIndex]}`;
};

// 工具函数：获取文件类型对应的图标
const getFileIcon = (fileType: string): string => {
  const type = fileType.toLowerCase();
  if (type.startsWith('image/')) return '🖼️';
  if (type.startsWith('application/pdf')) return '📄';
  if (type.startsWith('application/msword') || type.startsWith('application/vnd.openxmlformats-officedocument.wordprocessingml')) return '📝';
  if (type.startsWith('application/vnd.ms-excel') || type.startsWith('application/vnd.openxmlformats-officedocument.spreadsheetml')) return '📊';
  if (type.startsWith('application/vnd.ms-powerpoint') || type.startsWith('application/vnd.openxmlformats-officedocument.presentationml')) return '📋';
  if (type.startsWith('text/')) return '📄';
  if (type.startsWith('audio/')) return '🎵';
  if (type.startsWith('video/')) return '🎬';
  return '📎';
};

interface SingleFileAttachmentProps {
  fileName: string;
  fileSize: number;
  fileUrl: string;
  fileType: string;
}

const SingleFileAttachment: React.FC<SingleFileAttachmentProps> = ({ 
  fileName, 
  fileSize, 
  fileUrl, 
  fileType 
}) => {
  const handleDownload = () => {
    // 创建一个临时链接来下载文件
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AttachmentContainer onClick={handleDownload}>
      <FileIconContainer $fileType={fileType}>
        {getFileIcon(fileType)}
      </FileIconContainer>
      <FileInfoContainer>
        <FileName>{fileName}</FileName>
        <FileDetails>
          <span>{formatFileSize(fileSize)}</span>
          <span>{fileType.split('/')[1] || 'file'}</span>
        </FileDetails>
      </FileInfoContainer>
      <DownloadIcon>↓</DownloadIcon>
    </AttachmentContainer>
  );
};

export default SingleFileAttachment;
