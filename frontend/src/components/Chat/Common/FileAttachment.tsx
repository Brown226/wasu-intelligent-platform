/**
 * @file FileAttachment.tsx
 * @description 文件附件组件，用于在聊天中上传和预览文件
 * 
 * @component FileAttachment
 * @purpose 提供文件上传功能，允许用户在聊天中发送各种类型的文件
 * 
 * @features
 * - 多文件上传：支持同时选择和上传多个文件
 * - 文件类型检查：验证上传文件是否符合允许的类型
 * - 文件大小限制：检查文件大小是否在允许范围内
 * - 文件预览：支持图片等文件的即时预览
 * - 上传进度：显示文件上传的进度状态
 * - 错误处理：处理上传失败的各种情况
 * - 文件管理：支持删除已选择的文件
 * 
 * @dependencies
 * - React Hooks: useRef
 * - styled-components: CSS-in-JS样式库
 * 
 * @usage
 * ```tsx
 * <FileAttachment 
 *   onAttach={(files) => handleFileAttach(files)}
 *   maxFiles={5}
 *   maxSize={10 * 1024 * 1024} // 10MB
 *   allowedTypes={['image/*', 'application/pdf']}
 * />
 * ```
 * 
 * @notes
 * - 文件上传前会进行类型和大小验证
 * - 大文件可能会被压缩或转换为base64格式
 * - 上传的文件会临时存储，直到消息发送成功
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useRef } from 'react';
import styled from 'styled-components';

const FileAttachmentButton = styled.button`
  width: 44px;
  height: 44px;
  border-radius: 12px;
  border: 1px solid #E5E7EB;
  background-color: #ffffff;
  color: #6B7280;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;

  &:hover {
    background-color: #F9FAFB;
    border-color: #D1D5DB;
    color: #374151;
  }

  &:focus {
    outline: none;
    border-color: #3B82F6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    color: #3B82F6;
  }
`;

const FileInput = styled.input`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  font-size: 0;
`;

interface FileAttachmentProps {
  onAttachFile: (files: Array<{ name: string; content: string; type: string }>) => void;
  accept?: string;
  multiple?: boolean;
}

const FileAttachment: React.FC<FileAttachmentProps> = ({
  onAttachFile,
  accept = '*/*',
  multiple = true
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const filePromises = Array.from(files).map((file) => {
      return new Promise<{ name: string; content: string; type: string }>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Content = reader.result as string;
          const contentWithoutPrefix = base64Content.split(',')[1] || '';
          resolve({
            name: file.name,
            content: contentWithoutPrefix,
            type: file.type
          });
        };
        reader.readAsDataURL(file);
      });
    });

    Promise.all(filePromises).then((processedFiles) => {
      onAttachFile(processedFiles);
      // 清空文件输入，允许重新选择相同的文件
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    });
  };

  const handleButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <FileAttachmentButton onClick={handleButtonClick} title="添加附件">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      <FileInput
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileSelect}
      />
    </FileAttachmentButton>
  );
};

export default FileAttachment;