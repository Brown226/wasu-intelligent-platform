import React, { useState } from 'react';
import styled from 'styled-components';
import { ThinkingStep } from '../types';

const ThinkingContainer = styled.div`
  width: 100%;
  margin-bottom: 8px;
  background: #f8f9fa;
  border-radius: 8px;
  overflow: hidden;
`;

const ThinkingHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  background: #e9ecef;
  transition: all 0.2s ease;
  
  &:hover {
    background: #dee2e6;
  }
`;

const ThinkingIcon = styled.div`
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #6c757d;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 10px;
  flex-shrink: 0;
`;

const ThinkingTitle = styled.h4`
  margin: 0;
  font-size: 12px;
  font-weight: 500;
  color: #495057;
  flex: 1;
`;

const ExpandIcon = styled.span<{ expanded: boolean }>`
  font-size: 10px;
  color: #6c757d;
  transition: transform 0.2s ease;
  transform: rotate(${props => props.expanded ? '90deg' : '0deg'});
`;

const ThinkingContent = styled.div<{ expanded: boolean }>`
  max-height: ${props => props.expanded ? '500px' : '0'};
  overflow: hidden;
  transition: max-height 0.3s ease;
  background: white;
  padding: ${props => props.expanded ? '12px' : '0 12px'};
  border: 1px solid #e9ecef;
  border-top: none;
  border-radius: 0 0 8px 8px;
`;

const ThinkingText = styled.p`
  margin: 0;
  font-size: 13px;
  color: #495057;
  line-height: 1.5;
  white-space: pre-wrap;
`;

const CloseButton = styled.button`
  width: 16px;
  height: 16px;
  border: none;
  background: transparent;
  color: #6c757d;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  flex-shrink: 0;
  border-radius: 50%;
  transition: all 0.2s ease;
  
  &:hover {
    background: #dc3545;
    color: white;
  }
  
  &:active {
    transform: scale(0.95);
  }
`;

interface ThinkingProcessProps {
  steps: ThinkingStep[];
  onClose?: () => void;
}

const ThinkingProcess: React.FC<ThinkingProcessProps> = ({ steps, onClose }) => {
  const [expanded, setExpanded] = useState(false);
  
  if (!steps || steps.length === 0) {
    return null;
  }

  // 计算总思考时间
  const totalDuration = steps.reduce((sum, step) => sum + (step.duration || 0), 0);

  return (
    <ThinkingContainer>
      <ThinkingHeader onClick={() => setExpanded(!expanded)}>
        {onClose && (
          <CloseButton 
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            title="关闭思考过程"
          >
            ×
          </CloseButton>
        )}
        <ThinkingIcon>🧠</ThinkingIcon>
        <ThinkingTitle>已深度思考</ThinkingTitle>
        <ExpandIcon expanded={expanded}>▶</ExpandIcon>
      </ThinkingHeader>
      <ThinkingContent expanded={expanded}>
        <ThinkingText>
          {steps.map((step, index) => (
            <div key={step.id} style={{ marginBottom: index < steps.length - 1 ? '8px' : '0' }}>
              {step.content}
            </div>
          ))}
        </ThinkingText>
      </ThinkingContent>
    </ThinkingContainer>
  );
};

export default ThinkingProcess;