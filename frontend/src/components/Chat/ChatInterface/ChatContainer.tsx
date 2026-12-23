import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useAppSelector, useAppDispatch } from '../../../store/hooks';
import { selectUIState, setSidebarCollapsed } from '../../../store/Chat/uiSlice';
import Sidebar from '../../Sidebar/Sidebar';
import MainChat from '../../MainChat/MainChat';
import { useResponsive } from '../../../hooks/useResponsive';

const ChatContainerWrapper = styled.div`
  display: flex;
  height: 100vh;
  background-color: #F5F7FA;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
`;

const SidebarContainer = styled.div<{ collapsed: boolean }>`
  width: ${props => props.collapsed ? '0' : '25%'};
  min-width: ${props => props.collapsed ? '0' : '300px'};
  max-width: ${props => props.collapsed ? '0' : '400px'};
  transition: all 0.3s ease;
  overflow: hidden;
  border-right: 1px solid #E1E5EB;
  
  @media (max-width: 1024px) {
    position: fixed;
    left: 0;
    top: 0;
    height: 100vh;
    z-index: 1000;
    background-color: white;
    box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
  }
`;

const MainChatContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: white;
`;

const MobileSidebarToggle = styled.button`
  display: none;
  position: fixed;
  left: 16px;
  top: 16px;
  z-index: 1001;
  background: white;
  border: none;
  border-radius: 8px;
  padding: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  
  @media (max-width: 1024px) {
    display: block;
  }
`;

const Overlay = styled.div<{ visible: boolean }>`
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 999;
  
  @media (max-width: 1024px) {
    display: ${props => props.visible ? 'block' : 'none'};
  }
`;

const ChatContainer: React.FC = () => {
  const dispatch = useAppDispatch();
  const { sidebarCollapsed } = useAppSelector(selectUIState);
  const { isTablet, isMobile } = useResponsive();
  const [sidebarVisible, setSidebarVisible] = useState(false);

  // 响应式处理
  useEffect(() => {
    if (isTablet || isMobile) {
      dispatch(setSidebarCollapsed(true));
    } else {
      dispatch(setSidebarCollapsed(false));
    }
  }, [isTablet, isMobile, dispatch]);

  const handleSidebarToggle = () => {
    if (isTablet || isMobile) {
      setSidebarVisible(!sidebarVisible);
    } else {
      dispatch(setSidebarCollapsed(!sidebarCollapsed));
    }
  };

  const handleOverlayClick = () => {
    setSidebarVisible(false);
  };

  return (
    <ChatContainerWrapper>
      {(isTablet || isMobile) && (
        <MobileSidebarToggle onClick={handleSidebarToggle}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M3 12H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <path d="M3 6H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <path d="M3 18H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </MobileSidebarToggle>
      )}
      
      <Overlay 
        visible={sidebarVisible} 
        onClick={handleOverlayClick}
      />
      
      <SidebarContainer 
        collapsed={isTablet || isMobile ? !sidebarVisible : sidebarCollapsed}
      >
        <Sidebar />
      </SidebarContainer>
      
      <MainChatContainer>
        <MainChat />
      </MainChatContainer>
    </ChatContainerWrapper>
  );
};

export default ChatContainer;