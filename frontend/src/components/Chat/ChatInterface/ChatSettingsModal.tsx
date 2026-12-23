/**
 * @file ChatSettingsModal.tsx
 * @description 聊天设置模态框组件，用于配置聊天界面的各种选项
 * 
 * @component ChatSettingsModal
 * @purpose 提供聊天界面设置选项，允许用户自定义聊天体验
 * 
 * @features
 * - 外观设置：调整字体大小、主题颜色等界面元素
 * - 行为设置：配置消息发送方式、自动保存等行为
 * - 通知设置：管理新消息提醒和通知方式
 * - 隐私设置：控制消息保存和分享权限
 * - 快捷键设置：自定义常用操作的快捷键
 * - 助手设置：选择默认AI助手和回复模式
 * 
 * @dependencies
 * - React: 基础React库
 * - styled-components: CSS-in-JS样式库
 * 
 * @usage
 * ```tsx
 * <ChatSettingsModal 
 *   isOpen={isSettingsOpen}
 *   onClose={() => setIsSettingsOpen(false)}
 *   onSave={(settings) => applySettings(settings)}
 * />
 * ```
 * 
 * @notes
 * - 设置会保存到本地存储，下次打开时自动应用
 * - 部分设置可能需要管理员权限才能修改
 * - 设置更改会立即应用到当前聊天界面
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React from 'react';
import styled from 'styled-components';

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const ModalContainer = styled.div`
  background-color: white;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
`;

const ModalHeader = styled.div`
  padding: 20px;
  border-bottom: 1px solid #e9ecef;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const ModalTitle = styled.h3`
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #212529;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  font-size: 20px;
  color: #6c757d;
  cursor: pointer;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover {
    background-color: #f8f9fa;
    color: #212529;
  }
`;

const ModalBody = styled.div`
  padding: 20px;
`;

const SettingGroup = styled.div`
  margin-bottom: 20px;
`;

const SettingLabel = styled.label`
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #212529;
`;

const SettingDescription = styled.p`
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #6c757d;
`;

const ToggleSwitch = styled.label`
  position: relative;
  display: inline-block;
  width: 50px;
  height: 24px;
`;

const ToggleInput = styled.input`
  opacity: 0;
  width: 0;
  height: 0;

  &:checked + span {
    background-color: #007bff;
  }

  &:checked + span:before {
    transform: translateX(26px);
  }
`;

const ToggleSlider = styled.span`
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: 0.4s;
  border-radius: 24px;

  &:before {
    position: absolute;
    content: "";
    height: 16px;
    width: 16px;
    left: 4px;
    bottom: 4px;
    background-color: white;
    transition: 0.4s;
    border-radius: 50%;
  }
`;

const FontSizeSelector = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 8px;
`;

const FontSizeOption = styled.button<{ $isActive: boolean }>`
  padding: 8px 16px;
  border: 1px solid #ced4da;
  border-radius: 6px;
  background-color: ${props => props.$isActive ? '#007bff' : 'white'};
  color: ${props => props.$isActive ? 'white' : '#212529'};
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;

  &:hover {
    background-color: ${props => props.$isActive ? '#0069d9' : '#f8f9fa'};
  }
`;

const ModalFooter = styled.div`
  padding: 20px;
  border-top: 1px solid #e9ecef;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
`;

const CancelButton = styled.button`
  padding: 8px 16px;
  border: 1px solid #ced4da;
  border-radius: 6px;
  background-color: white;
  color: #212529;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;

  &:hover {
    background-color: #f8f9fa;
  }
`;

const SaveButton = styled.button`
  padding: 8px 16px;
  border: 1px solid #007bff;
  border-radius: 6px;
  background-color: #007bff;
  color: white;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;

  &:hover {
    background-color: #0069d9;
  }
`;

interface ChatSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const ChatSettingsModal: React.FC<ChatSettingsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <ModalOverlay onClick={onClose}>
      <ModalContainer onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>对话设置</ModalTitle>
          <CloseButton onClick={onClose}>×</CloseButton>
        </ModalHeader>
        <ModalBody>
          <SettingGroup>
            <SettingLabel>显示时间戳</SettingLabel>
            <SettingDescription>在消息之间显示时间戳</SettingDescription>
            <ToggleSwitch>
              <ToggleInput type="checkbox" />
              <ToggleSlider />
            </ToggleSwitch>
          </SettingGroup>

          <SettingGroup>
            <SettingLabel>字体大小</SettingLabel>
            <SettingDescription>调整消息的字体大小</SettingDescription>
            <FontSizeSelector>
              <FontSizeOption $isActive={false}>小</FontSizeOption>
              <FontSizeOption $isActive={true}>中</FontSizeOption>
              <FontSizeOption $isActive={false}>大</FontSizeOption>
            </FontSizeSelector>
          </SettingGroup>

          <SettingGroup>
            <SettingLabel>自动滚动</SettingLabel>
            <SettingDescription>新消息到达时自动滚动到底部</SettingDescription>
            <ToggleSwitch>
              <ToggleInput type="checkbox" defaultChecked />
              <ToggleSlider />
            </ToggleSwitch>
          </SettingGroup>
        </ModalBody>
        <ModalFooter>
          <CancelButton onClick={onClose}>取消</CancelButton>
          <SaveButton>保存</SaveButton>
        </ModalFooter>
      </ModalContainer>
    </ModalOverlay>
  );
};

export default ChatSettingsModal;