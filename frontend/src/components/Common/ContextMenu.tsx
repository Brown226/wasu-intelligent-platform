import React from 'react';
import styled from 'styled-components';

interface ContextMenuOption {
  id: string;
  label: string;
  icon?: React.ReactNode;
  isRecommended?: boolean;
  onClick: () => void;
}

interface ContextMenuProps {
  options: ContextMenuOption[];
  position: { x: number; y: number };
  isVisible: boolean;
  onClose: () => void;
}

const MenuContainer = styled.div.withConfig({ 
  shouldForwardProp: (prop) => !['position', 'isVisible'].includes(prop) 
})<{ position: { x: number; y: number }; isVisible: boolean }>`
  position: fixed;
  top: ${props => props.position.y}px;
  left: ${props => props.position.x}px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border: 1px solid #e8e8e8;
  z-index: 1000;
  min-width: 180px;
  opacity: ${props => props.isVisible ? 1 : 0};
  visibility: ${props => props.isVisible ? 'visible' : 'hidden'};
  transition: opacity 0.15s ease, visibility 0.15s ease;
  
  &::before {
    content: '';
    position: absolute;
    top: -5px;
    left: 20px;
    width: 10px;
    height: 10px;
    background: white;
    border-top: 1px solid #e8e8e8;
    border-left: 1px solid #e8e8e8;
    transform: rotate(45deg);
    z-index: -1;
  }
`;

const MenuItem = styled.div.withConfig({ 
  shouldForwardProp: (prop) => prop !== 'isRecommended' 
})<{ isRecommended?: boolean }>`
  padding: 10px 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  color: #333;
  transition: background-color 0.1s ease;
  
  &:hover {
    background-color: #f0f0f0;
  }
  
  &:first-child {
    border-top-left-radius: 8px;
    border-top-right-radius: 8px;
  }
  
  &:last-child {
    border-bottom-left-radius: 8px;
    border-bottom-right-radius: 8px;
  }
  
  ${props => props.isRecommended && `
    color: #1890ff;
    font-weight: 500;
  `}
`;

const RecommendedBadge = styled.span`
  font-size: 12px;
  color: #1890ff;
  margin-left: 8px;
`;

const Divider = styled.div`
  height: 1px;
  background-color: #e8e8e8;
  margin: 4px 0;
`;

const ContextMenu: React.FC<ContextMenuProps> = ({ options, position, isVisible, onClose }) => {
  React.useEffect(() => {
    const handleClickOutside = () => {
      onClose();
    };
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    
    if (isVisible) {
      document.addEventListener('click', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }
    
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  return (
    <MenuContainer position={position} isVisible={isVisible}>
      {options.map((option, index) => (
        <React.Fragment key={option.id}>
          <MenuItem
            isRecommended={option.isRecommended}
            onClick={() => {
              option.onClick();
              onClose();
            }}
          >
            <span>{option.label}</span>
            {option.isRecommended && <RecommendedBadge>推荐</RecommendedBadge>}
          </MenuItem>
          {index < options.length - 1 && <Divider />}
        </React.Fragment>
      ))}
    </MenuContainer>
  );
};

export default ContextMenu;

export type { ContextMenuOption };
