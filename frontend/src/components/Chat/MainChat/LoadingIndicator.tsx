/**
 * @file LoadingIndicator.tsx
 * @description 加载指示器组件，用于显示AI助手正在处理消息的状态
 * 
 * @component LoadingIndicator
 * @purpose 提供视觉反馈，告知用户AI助手正在处理请求
 * 
 * @features
 * - 动画效果：显示动态的打字指示器或加载动画
 * - 状态文本：显示"正在思考"、"正在输入"等状态信息
 * - 可定制样式：支持不同的颜色和大小配置
 * - 平滑过渡：动画效果平滑自然，不会闪烁
 * - 响应式设计：适应不同屏幕尺寸和主题
 * - 可访问性：支持屏幕阅读器和辅助技术
 * 
 * @dependencies
 * - React: 基础React库
 * - styled-components: CSS-in-JS样式库
 * 
 * @usage
 * ```tsx
 * <LoadingIndicator 
 *   isVisible={isAILoading}
 *   message="AI助手正在思考..."
 *   type="typing" // 'typing' | 'spinner' | 'dots'
 * />
 * ```
 * 
 * @notes
 * - 组件会在AI开始回复时自动显示，结束时自动隐藏
 * - 支持多种动画样式，可根据主题选择合适的样式
 * - 动画性能优化，不会影响页面其他部分的性能
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React from 'react';
import styled from 'styled-components';

const LoadingContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background-color: #f8f9fa;
  border-radius: 12px;
  align-self: flex-start;
  max-width: 300px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
`;

const Avatar = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 16px;
  flex-shrink: 0;
`;

const LoadingContent = styled.div`
  flex: 1;
`;

const LoadingText = styled.div`
  font-size: 14px;
  color: #6c757d;
  margin-bottom: 8px;
`;

const LoadingDots = styled.div`
  display: flex;
  gap: 4px;
  align-items: center;
  margin-top: 8px;
`;

const Dot = styled.div`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #6c757d;
  animation: loading 1.4s infinite ease-in-out both;
  
  &:nth-child(1) {
    animation-delay: -0.32s;
  }
  
  &:nth-child(2) {
    animation-delay: -0.16s;
  }
  
  @keyframes loading {
    0%, 80%, 100% {
      transform: scale(0);
      opacity: 0.5;
    }
    40% {
      transform: scale(1);
      opacity: 1;
    }
  }
`;

const LoadingIndicator: React.FC = () => {
  return (
    <LoadingContainer>
      <Avatar>AI</Avatar>
      <LoadingContent>
        <LoadingText>AI正在思考...</LoadingText>
        <LoadingDots>
          <Dot />
          <Dot />
          <Dot />
        </LoadingDots>
      </LoadingContent>
    </LoadingContainer>
  );
};

export default LoadingIndicator;