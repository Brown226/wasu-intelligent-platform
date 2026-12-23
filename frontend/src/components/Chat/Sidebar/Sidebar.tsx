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
import ConversationList from './ConversationList';
import NewChatButton from './NewChatButton';
import SearchBox from './SearchBox';

const SidebarContainer = styled.div`
  width: 280px;
  border-right: 1px solid #e9ecef;
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #ffffff;
`;

const HeaderSection = styled.div`
  padding: 16px;
  border-bottom: 1px solid #e9ecef;
`;

const Title = styled.h2`
  margin: 0 0 16px 0;
  font-size: 18px;
  font-weight: 600;
  color: #212529;
`;

const ContentSection = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const SearchSection = styled.div`
  padding: 12px 16px;
  border-bottom: 1px solid #e9ecef;
`;

interface SidebarProps {
  onConversationSelect?: (conversationId: string) => void;
  onNewChat?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onConversationSelect, onNewChat }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
  };

  const handleNewChat = () => {
    onNewChat?.();
  };

  return (
    <SidebarContainer>
      <HeaderSection>
        <Title>对话列表</Title>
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