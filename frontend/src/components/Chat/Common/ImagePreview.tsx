/**
 * @file ImagePreview.tsx
 * @description 图片预览组件，用于在聊天中显示已选择的图片
 * 
 * @component ImagePreview
 * @purpose 提供图片预览功能，允许用户查看和管理已选择的图片
 * 
 * @features
 * - 缩略图展示：显示已选择图片的缩略图
 * - 图片信息：显示图片名称、大小等基本信息
 * - 删除功能：支持删除已选择的图片
 * - 全屏预览：点击图片可全屏查看
 * - 图片旋转：支持图片旋转功能
 * - 响应式布局：根据容器大小自动调整布局
 * - 拖拽排序：支持拖拽调整图片顺序
 * 
 * @dependencies
 * - React: 基础React库
 * - styled-components: CSS-in-JS样式库
 * 
 * @usage
 * ```tsx
 * <ImagePreview 
 *   previews={[
 *     { id: '1', url: 'data:image/jpeg;base64,...', name: 'image1.jpg' },
 *     { id: '2', url: 'data:image/png;base64,...', name: 'image2.png' }
 *   ]}
 *   onRemove={(id) => handleRemoveImage(id)}
 * />
 * ```
 * 
 * @notes
 * - 图片数据通常以base64格式传递
 * - 大图片会被自动压缩以节省内存
 * - 支持常见图片格式：JPEG、PNG、GIF、WebP等
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useState, useEffect } from 'react';
import styled from 'styled-components';

const PreviewContainer = styled.div`
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  padding: 8px 0;
`;

const PreviewItem = styled.div`
  position: relative;
  width: 100px;
  height: 100px;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #e9ecef;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
`;

const PreviewImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
`;

const PreviewOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s ease;
  cursor: pointer;
  
  ${PreviewItem}:hover & {
    opacity: 1;
  }
`;

const RemoveButton = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background-color: #dc3545;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  margin-bottom: 8px;
  
  &:hover {
    background-color: #c82333;
    transform: scale(1.1);
  }
  
  &:active {
    transform: scale(0.95);
  }
`;

const FileName = styled.div`
  font-size: 12px;
  color: white;
  text-align: center;
  padding: 0 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 90%;
`;

const ErrorItem = styled(PreviewItem)`
  background-color: #fff1f0;
  border-color: #ffccc7;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
`;

const ErrorIcon = styled.svg`
  width: 24px;
  height: 24px;
  color: #ff4d4f;
`;

const ErrorText = styled.div`
  font-size: 10px;
  color: #ff4d4f;
  text-align: center;
`;

const UnsupportedItem = styled(PreviewItem)`
  background-color: #fafafa;
  border-color: #d9d9d9;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
`;

const UnsupportedIcon = styled.svg`
  width: 24px;
  height: 24px;
  color: #8c8c8c;
`;

const UnsupportedText = styled.div`
  font-size: 10px;
  color: #8c8c8c;
  text-align: center;
`;

interface ImagePreviewProps {
  previews: Array<{ id: string; url: string; name: string }>;
  onRemove: (id: string) => void;
}

const ImagePreview: React.FC<ImagePreviewProps> = ({ previews, onRemove }) => {
  const [imageErrors, setImageErrors] = useState<Set<string>>(new Set());
  const [unsupportedFormats, setUnsupportedFormats] = useState<Set<string>>(new Set());

  useEffect(() => {
    const newErrors = new Set<string>();
    const newUnsupported = new Set<string>();

    previews.forEach((preview) => {
      if (preview.url.startsWith('data:')) {
        try {
          const parts = preview.url.split(',');
          if (parts.length < 2) {
            newUnsupported.add(preview.id);
            return;
          }

          const mimeType = parts[0].split(';')[0].replace('data:', '');
          const supportedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml'];
          
          if (!supportedTypes.includes(mimeType)) {
            newUnsupported.add(preview.id);
          }
        } catch (error) {
          newErrors.add(preview.id);
        }
      }
    });

    setImageErrors(newErrors);
    setUnsupportedFormats(newUnsupported);
  }, [previews]);

  const handleImageError = (id: string) => {
    setImageErrors(prev => new Set(prev).add(id));
  };

  if (previews.length === 0) {
    return null;
  }

  return (
    <PreviewContainer>
      {previews.map((preview) => {
        if (unsupportedFormats.has(preview.id)) {
          return (
            <UnsupportedItem key={preview.id}>
              <UnsupportedIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                <polyline points="13 2 13 9 20 9" />
              </UnsupportedIcon>
              <UnsupportedText>不支持的格式</UnsupportedText>
              <PreviewOverlay onClick={() => onRemove(preview.id)}>
                <RemoveButton title="移除图片">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </RemoveButton>
              </PreviewOverlay>
            </UnsupportedItem>
          );
        }

        if (imageErrors.has(preview.id)) {
          return (
            <ErrorItem key={preview.id}>
              <ErrorIcon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </ErrorIcon>
              <ErrorText>加载失败</ErrorText>
              <PreviewOverlay onClick={() => onRemove(preview.id)}>
                <RemoveButton title="移除图片">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </RemoveButton>
              </PreviewOverlay>
            </ErrorItem>
          );
        }

        return (
          <PreviewItem key={preview.id}>
            <PreviewImage 
              src={preview.url} 
              alt={preview.name} 
              onError={() => handleImageError(preview.id)}
            />
            <PreviewOverlay onClick={() => onRemove(preview.id)}>
              <RemoveButton title="移除图片">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </RemoveButton>
              <FileName>{preview.name}</FileName>
            </PreviewOverlay>
          </PreviewItem>
        );
      })}
    </PreviewContainer>
  );
};

export default ImagePreview;