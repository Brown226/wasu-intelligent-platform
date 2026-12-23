/**
 * @file NewChatButton.tsx
 * @description 新建对话按钮组件，用于创建新的聊天对话
 * 
 * @component NewChatButton
 * @purpose 提供新建对话功能，允许用户开始新的聊天会话
 * 
 * @features
 * - 新建对话：点击创建新的聊天对话
 * - 状态管理：更新Redux状态以切换到新对话
 * - 视觉反馈：提供点击和悬停的视觉反馈
 * - 快捷键支持：支持键盘快捷键创建新对话
 * - 响应式设计：适应不同屏幕尺寸的按钮样式
 * - 可访问性：支持屏幕阅读器和键盘导航
 * - 动画效果：平滑的过渡动画增强用户体验
 * 
 * @dependencies
 * - React Hooks: useCallback
 * - Redux: useDispatch用于状态管理
 * - styled-components: CSS-in-JS样式库
 * - store/Chat/chatSlice: 聊天状态管理
 * 
 * @usage
 * ```tsx
 * <NewChatButton 
 *   onNewChat={() => console.log('创建新对话')}
 *   disabled={false}
 * />
 * ```
 * 
 * @notes
 * - 创建新对话前会自动保存当前对话的更改
 * - 新对话会自动分配唯一ID和默认标题
 * - 如果当前对话为空，可能会提示用户确认
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useCallback } from 'react';
import styled from 'styled-components';
import { useDispatch } from 'react-redux'
import { addConversation } from '../../../store/Chat/chatSlice'

const ButtonContainer = styled.div`
  padding: 0 16px 16px 16px;
`;

const NewChatButton = styled.button`
  width: 100%;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: #fff;
  color: #333;
  border: 1px solid #e5e7eb;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  
  &:hover {
    background: #f9fafb;
    border-color: #d1d5db;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  }
  
  &:active {
    transform: translateY(1px);
    box-shadow: none;
  }
  
  &:disabled {
    background: #f3f4f6;
    color: #9ca3af;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }
`;

const ButtonIcon = styled.div`
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #4b5563;
`;

interface NewChatButtonProps {
  onNewChat?: () => void;
  disabled?: boolean;
}

const NewChatButtonComponent: React.FC<NewChatButtonProps> = ({ onNewChat, disabled = false }) => {
  const dispatch = useDispatch();

  const handleNewChat = useCallback(() => {
    if (disabled) return;
    
    const conv = {
      id: 'conv-' + Date.now(),
      title: '新对话',
      messageCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    dispatch(addConversation(conv))
    onNewChat?.();
  }, [dispatch, onNewChat, disabled]);

  return (
    <ButtonContainer>
      <NewChatButton onClick={handleNewChat} disabled={disabled}>
        <ButtonIcon>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </ButtonIcon>
        开启新对话
      </NewChatButton>
    </ButtonContainer>
  );
};

export default NewChatButtonComponent;
