/**
 * @file SingleImagePreview.tsx
 * @description 单个图片预览组件，用于在聊天消息中显示单张图片
 * 
 * @component SingleImagePreview
 * @purpose 提供单张图片的预览功能
 * 
 * @features
 * - 图片展示：显示单张图片
 * - 点击放大：点击图片可查看原图
 * - 响应式设计：自适应容器大小
 * 
 * @dependencies
 * - React: 基础React库
 * - styled-components: CSS-in-JS样式库
 * 
 * @usage
 * ```tsx
 * <SingleImagePreview 
 *   src="https://example.com/image.jpg" 
 *   alt="图片描述" 
 *   width={300} 
 *   height={200} 
 * />
 * ```
 */

import React, { useState, useEffect } from 'react';
import styled from 'styled-components';

const PreviewContainer = styled.div`
  display: inline-block;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  transition: transform 0.2s ease;
  position: relative;
  max-width: 100%;
  max-height: 300px;

  &:hover {
    transform: scale(1.02);
  }
`;

const PreviewImage = styled.img<{ width?: number; height?: number }>`
  width: ${props => props.width ? `${props.width}px` : 'auto'};
  height: ${props => props.height ? `${props.height}px` : 'auto'};
  max-width: 100%;
  max-height: 300px;
  object-fit: cover;
  display: block;
`;

const ErrorContainer = styled.div<{ width?: number; height?: number }>`
  width: ${props => props.width ? `${props.width}px` : '200px'};
  height: ${props => props.height ? `${props.height}px` : '150px'};
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #ffccc7;
  background-color: #fff1f0;
  border-radius: 8px;
  color: #ff4d4f;
  font-size: 14px;
  text-align: center;
  padding: 12px;
  box-sizing: border-box;
`;

const UnsupportedFormatContainer = styled.div<{ width?: number; height?: number }>`
  width: ${props => props.width ? `${props.width}px` : '200px'};
  height: ${props => props.height ? `${props.height}px` : '150px'};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px dashed #d9d9d9;
  background-color: #fafafa;
  border-radius: 8px;
  color: #8c8c8c;
  font-size: 13px;
  text-align: center;
  padding: 12px;
  box-sizing: border-box;
  gap: 8px;
`;

const FileIcon = styled.svg`
  width: 32px;
  height: 32px;
  opacity: 0.5;
`;

interface SingleImagePreviewProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

const SingleImagePreview: React.FC<SingleImagePreviewProps> = ({ 
  src, 
  alt, 
  width, 
  height 
}) => {
  const [loadError, setLoadError] = useState(false);
  const [isUnsupportedFormat, setIsUnsupportedFormat] = useState(false);

  useEffect(() => {
    setLoadError(false);
    setIsUnsupportedFormat(false);

    if (src.startsWith('data:')) {
      try {
        const parts = src.split(',');
        if (parts.length < 2) {
          setIsUnsupportedFormat(true);
          return;
        }

        const mimeType = parts[0].split(';')[0].replace('data:', '');
        const supportedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml'];
        
        if (!supportedTypes.includes(mimeType)) {
          setIsUnsupportedFormat(true);
        }
      } catch (error) {
        setLoadError(true);
      }
    }
  }, [src]);

  const handleImageClick = () => {
    if (!loadError && !isUnsupportedFormat) {
      window.open(src, '_blank');
    }
  };

  const handleImageError = () => {
    setLoadError(true);
  };

  if (isUnsupportedFormat) {
    return (
      <UnsupportedFormatContainer width={width} height={height}>
        <FileIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
          <polyline points="13 2 13 9 20 9" />
        </FileIcon>
        <div>不支持的图片格式</div>
      </UnsupportedFormatContainer>
    );
  }

  if (loadError) {
    return (
      <ErrorContainer width={width} height={height}>
        图片加载失败
      </ErrorContainer>
    );
  }

  return (
    <PreviewContainer onClick={handleImageClick}>
      <PreviewImage 
        src={src} 
        alt={alt} 
        width={width} 
        height={height} 
        onError={handleImageError}
      />
    </PreviewContainer>
  );
};

export default SingleImagePreview;
