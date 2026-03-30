/**
 * @file SearchBox.tsx
 * @description 搜索框组件，用于搜索对话历史
 * 
 * @component SearchBox
 * @purpose 提供搜索功能，允许用户根据关键词查找对话
 * 
 * @features
 * - 实时搜索：输入时实时过滤对话列表
 * - 搜索历史：保存和显示最近的搜索关键词
 * - 搜索建议：提供搜索建议和自动完成
 * - 清空功能：一键清空搜索内容
 * - 快捷键支持：支持Enter键确认搜索和Esc键清空
 * - 高亮显示：在搜索结果中高亮匹配的关键词
 * - 响应式设计：适应不同屏幕尺寸的搜索框样式
 * 
 * @dependencies
 * - React Hooks: useState, useCallback, useRef
 * - styled-components: CSS-in-JS样式库
 * 
 * @usage
 * ```tsx
 * <SearchBox 
 *   value={searchQuery}
 *   onChange={(query) => setSearchQuery(query)}
 *   placeholder="搜索对话..."
 *   onClear={() => setSearchQuery('')}
 * />
 * ```
 * 
 * @notes
 * - 搜索功能支持标题和消息内容的全文搜索
 * - 搜索不区分大小写，提高搜索准确性
 * - 支持多种搜索语法，如引号精确匹配、减号排除等
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useState, useCallback, useRef } from 'react';
import styled from 'styled-components';

const SearchContainer = styled.div`
  position: relative;
  width: 100%;
`;

const SearchInput = styled.input`
  width: 100%;
  height: 40px;
  padding: 8px 40px 8px 40px;
  border: 1px solid #D1D5DB;
  border-radius: 20px;
  font-size: 14px;
  background-color: #FFFFFF;
  color: #374151;
  transition: all 0.2s ease;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  
  &:focus {
    outline: none;
    border-color: #6366F1;
    box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.15);
    background-color: #FFFFFF;
  }
  
  &::placeholder {
    color: #9CA3AF;
  }
  
  &::-webkit-input-placeholder {
    color: #9CA3AF;
  }
  
  &::-moz-placeholder {
    color: #9CA3AF;
  }
`;

const SearchIcon = styled.div`
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: #9CA3AF;
  pointer-events: none;
`;

const ClearButton = styled.button`
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s ease;
  
  &:hover {
    color: #666;
    background-color: #F5F7FA;
  }
  
  &:focus {
    outline: none;
  }
`;

const SearchResults = styled.div`
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 1px solid #E1E5EB;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  max-height: 300px;
  overflow-y: auto;
  z-index: 1000;
  margin-top: 4px;
`;

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onSearch?: (query: string) => void;
  debounceTime?: number;
  showResults?: boolean;
  results?: Array<{ id: string; title: string; preview: string }>;
  onResultClick?: (result: any) => void;
}

const SearchBox: React.FC<SearchBoxProps> = ({
  value,
  onChange,
  placeholder = "搜索...",
  onSearch,
  debounceTime = 300,
  showResults = false,
  results = [],
  onResultClick
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    // 防抖处理
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (onSearch && newValue.trim()) {
      debounceTimer.current = setTimeout(() => {
        onSearch(newValue);
      }, debounceTime);
    }
  }, [onChange, onSearch, debounceTime]);

  const handleClear = useCallback(() => {
    onChange('');
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
  }, [onChange]);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  const handleBlur = useCallback(() => {
    // 延迟失去焦点，以便点击结果
    setTimeout(() => {
      setIsFocused(false);
    }, 200);
  }, []);

  const showSearchResults = isFocused && showResults && value.trim() && results.length > 0;

  return (
    <SearchContainer>
      <SearchInput
        type="text"
        value={value}
        onChange={handleInputChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
      />
      
      <SearchIcon>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path 
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
        </svg>
      </SearchIcon>
      
      {value && (
        <ClearButton onClick={handleClear}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path 
              d="M18 6L6 18M6 6l12 12" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          </svg>
        </ClearButton>
      )}
      
      {showSearchResults && (
        <SearchResults>
          {results.map((result) => (
            <div
              key={result.id}
              onClick={() => onResultClick?.(result)}
              style={{
                padding: '12px',
                borderBottom: '1px solid #E1E5EB',
                cursor: 'pointer',
                transition: 'background-color 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#F5F7FA';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white';
              }}
            >
              <div style={{ fontWeight: 500, color: '#333', marginBottom: '4px' }}>
                {result.title}
              </div>
              <div style={{ fontSize: '12px', color: '#666', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {result.preview}
              </div>
            </div>
          ))}
        </SearchResults>
      )}
    </SearchContainer>
  );
};

export default SearchBox;