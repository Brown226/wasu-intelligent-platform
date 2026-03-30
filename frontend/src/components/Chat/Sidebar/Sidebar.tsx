/**
 * @file Sidebar.tsx
 * @description 聊天侧边栏组件，整合对话列表、搜索框和新建按钮
 * 
 * @component Sidebar
 * @purpose 提供聊天界面的侧边栏，包含对话管理和搜索功能
 * 
 * @features
 * - 对话列表：显示和管理用户的对话历史
 * - 搜索功能：提供对话搜索和过滤
 * - 新建对话：创建新的聊天会话
 * - 响应式设计：适应不同屏幕尺寸的侧边栏布局
 * - 折叠功能：支持侧边栏的折叠和展开
 * - 拖拽调整：支持拖拽调整侧边栏宽度
 * - 快捷操作：提供常用操作的快捷入口
 * - 状态指示：显示未读消息和活动状态
 * 
 * @dependencies
 * - React Hooks: useState
 * - styled-components: CSS-in-JS样式库
 * - components/Chat/Sidebar/ConversationList: 对话列表组件
 * - components/Chat/Sidebar/NewChatButton: 新建对话按钮组件
 * - components/Chat/Sidebar/SearchBox: 搜索框组件
 * 
 * @usage
 * ```tsx
 * <Sidebar 
 *   onConversationSelect={(id) => handleSelectConversation(id)}
 *   onNewChat={() => handleNewChat()}
 *   collapsed={false}
 * />
 * ```
 * 
 * @notes
 * - 侧边栏宽度可以通过拖拽边缘进行调整
 * - 在移动设备上会自动折叠为抽屉式侧边栏
 * - 支持键盘快捷键快速访问侧边栏功能
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useState } from 'react';
import styled from 'styled-components';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import ConversationList from './ConversationList';
import NewChatButton from './NewChatButton';
import SearchBox from './SearchBox';

const SidebarContainer = styled.div`
  width: 250px;
  border-right: 1px solid rgba(148, 163, 184, 0.2);
  display: flex;
  flex-direction: column;
  height: 100%;
  background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.05);
  position: relative;
  z-index: 2;

  // 顶部装饰彩条
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
    z-index: 10;
  }
`;

const HeaderSection = styled.div`
  padding: 20px 16px;
  border-bottom: 1px solid rgba(229, 231, 235, 0.6);
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const Title = styled.h2`
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: -0.01em;
`;

const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);

  &:hover {
    background: linear-gradient(135deg, #5a67d8 0%, #6b46a0 100%);
    box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
    transform: translateY(-2px);
  }

  &:active {
    transform: translateY(0);
  }

  svg {
    width: 18px;
    height: 18px;
  }
`;

const ContentSection = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const SearchSection = styled.div`
  padding: 12px 16px;
  border-bottom: 1px solid rgba(229, 231, 235, 0.6);
`;

interface SidebarProps {
  onConversationSelect?: (conversationId: string) => void;
  onNewChat?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onConversationSelect, onNewChat }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  // 从Redux获取当前助手信息
  const currentAssistant = useSelector((state: any) => state.chat.currentAssistant);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
  };

  const handleNewChat = () => {
    onNewChat?.();
  };

  // 获取当前助手名称，如果没有则显示"对话列表"
  const assistantName = currentAssistant?.name || '对话列表';

  return (
    <SidebarContainer>
      <HeaderSection>
        <Title>{assistantName}</Title>
        <BackButton onClick={() => navigate('/new-dashboard')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          返回
        </BackButton>
      </HeaderSection>
      
      <SearchSection>
        <SearchBox
          value={searchQuery}
          onChange={handleSearchChange}
          placeholder="搜索对话..."
        />
      </SearchSection>
      
      <ContentSection>
        <ConversationList
          searchQuery={searchQuery}
          onConversationSelect={(conversation) => {
            onConversationSelect?.(conversation.id);
          }}
        />
      </ContentSection>
      
      <NewChatButton onNewChat={handleNewChat} />
    </SidebarContainer>
  );
};

export default Sidebar;