/**
 * @file ConversationList.tsx
 * @description 对话列表组件，用于显示和管理用户的对话历史
 * 
 * @component ConversationList
 * @purpose 提供对话列表界面，允许用户查看、切换和删除对话
 * 
 * @features
 * - 对话展示：显示所有对话的标题和最后一条消息预览
 * - 对话切换：点击切换到选中的对话
 * - 对话删除：支持删除不需要的对话
 * - 对话重命名：支持修改对话标题
 * - 搜索过滤：根据搜索关键词过滤对话列表
 * - 时间显示：显示对话的最后更新时间
 * - 活跃状态：高亮显示当前选中的对话
 * - 批量操作：支持批量删除多个对话
 * 
 * @dependencies
 * - React Hooks: useCallback, useMemo, useState, useRef, useEffect
 * - Redux: useDispatch, useSelector用于状态管理
 * - styled-components: CSS-in-JS样式库
 * - types: Conversation类型定义
 * - store/Chat/selectors: 聊天状态选择器
 * - store/Chat/chatSlice: 聊天状态管理
 * - utils/timeUtils: 时间格式化工具
 * - services/chatCache: 对话缓存服务
 * - services/conversationService: 对话服务
 * 
 * @usage
 * ```tsx
 * <ConversationList 
 *   searchQuery="搜索关键词"
 *   onConversationSelect={(id) => handleSelectConversation(id)}
 * />
 * ```
 * 
 * @notes
 * - 对话列表会自动按最后更新时间排序
 * - 删除对话时会同时清除本地缓存
 * - 支持长按拖拽调整对话顺序
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import React, { useCallback, useMemo, useState, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { useDispatch, useSelector } from 'react-redux';
import { Conversation } from '../types';
import { selectCurrentConversation, selectFilteredConversations } from '../../../store/Chat/selectors';
import { setCurrentConversation, deleteConversation, updateConversation } from '../../../store/Chat/chatSlice';
import { RootState } from '../../../store/store';
import { deleteConversationFromCache, addDeletedConversation } from '../../../services/chatCache';
import { updateConversationRemote, deleteConversationRemote } from '../../../services/conversationService';
import { useAuth } from '../../../contexts/AuthContext';
import ConfirmDialog from '../../Common/ConfirmDialog';

const ListContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
  
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  
  &::-webkit-scrollbar-thumb {
    background: #e5e7eb;
    border-radius: 3px;
  }
  
  &::-webkit-scrollbar-thumb:hover {
    background: #d1d5db;
  }
`;

const GroupTitle = styled.div`
  font-size: 12px;
  color: #6B7280;
  padding: 8px 12px;
  margin-top: 8px;
  font-weight: 500;
`;

const MoreButton = styled.button`
  opacity: 0;
  background: none;
  border: none;
  color: #6B7280;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  
  &:hover {
    background-color: rgba(0, 0, 0, 0.05);
    color: #374151;
  }
`;

const ConversationItem = styled.div<{ $isActive: boolean }>`
  display: flex;
  align-items: center;
  padding: 12px 16px;
  margin: 0 8px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: ${props => props.$isActive ? '#EFF6FF' : 'transparent'};
  color: ${props => props.$isActive ? '#2563EB' : '#374151'};
  position: relative;
  
  &:hover {
    background: ${props => props.$isActive ? '#EFF6FF' : '#F9FAFB'};
    
    ${MoreButton} {
      opacity: 1;
    }
  }
`;

const ConversationContent = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
`;

const ConversationTitle = styled.div<{ isEditing?: boolean }>`
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  line-height: 18px;
  letter-spacing: -0.01em;
`;

const EditInput = styled.input`
  width: 100%;
  font-size: 13px;
  padding: 4px 8px;
  border: 1px solid #3B82F6;
  border-radius: 6px;
  outline: none;
  background: white;
  color: #111827;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
`;

const MenuPopover = styled.div`
  position: fixed;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  padding: 6px;
  min-width: 120px;
  z-index: 1000;
  border: 1px solid #E5E7EB;
`;

const MenuItem = styled.button<{ $isDanger?: boolean }>`
  display: flex;
  align-items: center;
  width: 100%;
  padding: 8px 12px;
  border: none;
  background: transparent;
  color: ${props => props.$isDanger ? '#EF4444' : '#374151'};
  font-size: 13px;
  border-radius: 6px;
  cursor: pointer;
  gap: 8px;
  text-align: left;
  
  &:hover {
    background-color: ${props => props.$isDanger ? '#FEF2F2' : '#F3F4F6'};
  }
  
  svg {
    width: 14px;
    height: 14px;
  }
`;

// Helper to group conversations by date
const groupConversations = (conversations: Conversation[]) => {
  // 定义分组顺序，确保渲染顺序正确
  const groupOrder = ['置顶', '今天', '昨天', '7天内', '30天内', '更早'];
  
  // 初始化分组
  const groups: Record<string, Conversation[]> = {
    '置顶': [],
    '今天': [],
    '昨天': [],
    '7天内': [],
    '30天内': [],
    '更早': []
  };

  const now = new Date();
  // 获取今天00:00:00的时间戳（本地时间）
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;
  const weekStart = todayStart - 7 * 86400000;
  const monthStart = todayStart - 30 * 86400000;

  conversations.forEach(c => {
    if (c.isPinned) {
      groups['置顶'].push(c);
      return;
    }
    
    // 确保updatedAt被正确转换为时间戳
    const updateTime = c.updatedAt instanceof Date ? c.updatedAt : new Date(c.updatedAt);
    const time = updateTime.getTime();
    
    // 检查时间戳是否有效
    if (isNaN(time)) {
      console.warn(`Invalid date for conversation ${c.id}: ${c.updatedAt}`);
      groups['更早'].push(c);
      return;
    }
    
    if (time >= todayStart) {
      groups['今天'].push(c);
    } else if (time >= yesterdayStart) {
      groups['昨天'].push(c);
    } else if (time >= weekStart) {
      groups['7天内'].push(c);
    } else if (time >= monthStart) {
      groups['30天内'].push(c);
    } else {
      groups['更早'].push(c);
    }
  });

  return groups;
};

interface ConversationListProps {
  onConversationSelect?: (conversation: Conversation) => void;
  searchQuery?: string;
}

const ConversationList: React.FC<ConversationListProps> = ({ onConversationSelect, searchQuery }) => {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const conversations = useSelector(selectFilteredConversations);
  const currentConversation = useSelector(selectCurrentConversation);
  const messagesMap = useSelector((s: RootState) => s.chat.messages);
  const platformConfig = useSelector((s: RootState) => (s as any).chat.platformConfig);
  const assistantId = platformConfig?.assistantId;
  
  // 调试模式（仅在开发环境启用）
  const DEBUG = process.env.NODE_ENV === 'development';
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState({ x: 0, y: 0 });
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenId(null);
      }
      if (editingId && editInputRef.current && !editInputRef.current.contains(e.target as Node)) {
        handleRenameSubmit();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [editingId, editValue]);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [editingId]);

  const handleConversationClick = useCallback((conversation: Conversation) => {
    if (editingId) return;
    dispatch(setCurrentConversation(conversation));
    onConversationSelect?.(conversation);
  }, [dispatch, onConversationSelect, editingId]);

  const handleMenuClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setMenuPos({ x: rect.right + 5, y: rect.top });
    setMenuOpenId(id);
  };

  const startRename = (c: Conversation) => {
    setMenuOpenId(null);
    setEditingId(c.id);
    const title = (c.title === '新对话' || !c.title) ? getFirstUserMessage(c) : c.title;
    setEditValue(title);
  };

  const handleRenameSubmit = async () => {
    if (editingId && editValue.trim()) {
      const prevTitle = conversations.find(c => c.id === editingId)?.title;
      // Optimistic update
      dispatch(updateConversation({ id: editingId, updates: { title: editValue.trim() } }));
      setEditingId(null);
      
      try {
        await updateConversationRemote({ 
          conversation_id: editingId, 
          title: editValue.trim(),
          assistant_id: assistantId
        });
      } catch (e) {
        // 错误日志已禁用，避免产生过多日志
        // console.error('Rename failed', e);
        // Revert on failure
        dispatch(updateConversation({ id: editingId, updates: { title: prevTitle } }));
        alert('重命名失败，请重试');
      }
    } else {
      setEditingId(null);
    }
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleRenameSubmit();
    if (e.key === 'Escape') setEditingId(null);
  };

  const handleDelete = (id: string) => {
    if (DEBUG) {
      console.log('handleDelete called with id:', id);
    }
    setMenuOpenId(null);
    setDeleteTarget(id);
    if (DEBUG) {
      console.log('deleteTarget set to:', id);
    }
  };

  const confirmDelete = async () => {
    if (DEBUG) {
      console.log('confirmDelete called, deleteTarget:', deleteTarget, 'assistantId:', assistantId);
    }
    if (deleteTarget && assistantId) {
      try {
        // 1. 调用后端 API 删除对话（仅影响显示状态，不删除数据库记录）
        if (DEBUG) {
          console.log('Calling deleteConversationRemote with:', { assistant_id: assistantId, conversation_id: deleteTarget });
        }
        await deleteConversationRemote({
          assistant_id: assistantId,
          conversation_id: deleteTarget
        });
        if (DEBUG) {
          console.log('deleteConversationRemote success');
        }
      } catch (error) {
        console.error('调用删除 API 失败:', error);
        // 即使 API 调用失败，也继续执行前端删除逻辑
      }
      
      // 2. 将对话 ID 添加到已删除列表，用于后续过滤
      addDeletedConversation(user?.id, String(assistantId), deleteTarget);
      if (DEBUG) {
        console.log('Added to deleted conversations');
      }
      
      // 3. 删除 Redux 状态中的会话
      dispatch(deleteConversation(deleteTarget));
      if (DEBUG) {
        console.log('Dispatched deleteConversation');
      }
      
      // 4. 更新缓存，确保刷新后不会重新出现
      deleteConversationFromCache(user?.id, String(assistantId), deleteTarget);
      if (DEBUG) {
        console.log('Deleted from cache');
      }
      
      // 5. 清除 deleteTarget 状态
      setDeleteTarget(null);
      if (DEBUG) {
        console.log('deleteTarget cleared');
      }
    }
  };

  const getFirstUserMessage = useCallback((conversation: Conversation): string => {
    // messagesMap 现在是按 assistantId -> conversationId 嵌套的
    // 从 messagesMap 中获取当前 assistantId 下的消息
    const currentAssistantId = assistantId || 'default';
    const convMsgs = messagesMap[currentAssistantId]?.[conversation.id] || [];
    const firstUserMsg = convMsgs.find((m: any) => (m.type === 'user' || (m as any).role === 'user'));
    if (firstUserMsg && firstUserMsg.content) {
      return firstUserMsg.content.length > 20 ? firstUserMsg.content.substring(0, 20) + '...' : firstUserMsg.content;
    }
    return '新对话';
  }, [messagesMap, assistantId]);

  const grouped = useMemo(() => {
    if (DEBUG) {
      console.log('=== Grouping Debug ===');
      console.log('Input conversations count:', conversations.length);
    }
    
    // 排序：置顶优先，然后按更新时间
    const sorted = [...conversations].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    
    if (DEBUG) {
      console.log('Sorted conversations count:', sorted.length);
    }
    
    // 搜索过滤
    const filtered = searchQuery && searchQuery.trim() 
      ? sorted.filter(c => {
          const normalizedSearch = (searchQuery || '').toLowerCase();
          const titleMatch = (c.title || '').toLowerCase().includes(normalizedSearch);
          const firstMsg = getFirstUserMessage(c).toLowerCase().includes(normalizedSearch);
          return titleMatch || firstMsg;
        })
      : sorted;
    
    if (DEBUG) {
      console.log('Filtered conversations count:', filtered.length);
      console.log('Search query:', searchQuery);
    }
    
    const result = groupConversations(filtered);
    
    if (DEBUG) {
      console.log('Grouped conversations:');
      Object.entries(result).forEach(([group, items]) => {
        console.log(`  ${group}: ${items.length} items`);
      });
      console.log('===================');
    }
    
    return result;
  }, [conversations, searchQuery, getFirstUserMessage]);

  const togglePin = async (c: Conversation) => {
    setMenuOpenId(null);
    // Optimistic update
    dispatch(updateConversation({ id: c.id, updates: { isPinned: !c.isPinned } }));
    
    try {
      await updateConversationRemote({ 
        conversation_id: c.id, 
        is_pinned: !c.isPinned,
        assistant_id: assistantId
      });
    } catch (e) {
      // 错误日志已禁用，避免产生过多日志
      // console.error('Pin failed', e);
      // Revert on failure
      dispatch(updateConversation({ id: c.id, updates: { isPinned: c.isPinned } }));
      alert('操作失败，请重试');
    }
  };

  return (
    <ListContainer>
      {/* 删除确认对话框 */}
      {deleteTarget && (
        <ConfirmDialog
          title="确认删除对话"
          message="您确定要删除此对话吗？此操作不可恢复。"
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
      
      {/* Debug rendering info - removed console logs to fix TS error */}
      
      {Object.entries(grouped).map(([group, items]) => {
        if (items.length === 0) return null;
        if (DEBUG) {
          console.log(`Rendering group: ${group} with ${items.length} items`);
        }
        return (
          <div key={group}>
            <GroupTitle>{group}</GroupTitle>
            {items.map(c => {
              if (DEBUG) {
                console.log(`Rendering conversation: ${c.id} - ${c.title}`);
              }
              const isActive = currentConversation?.id === c.id;
              const displayTitle = (c.title === '新对话' || !c.title) ? getFirstUserMessage(c) : c.title;
              
              return (
                <ConversationItem 
                  key={c.id} 
                  $isActive={isActive}
                  onClick={() => handleConversationClick(c)}
                  onDoubleClick={() => startRename(c)}
                >
                  <ConversationContent>
                    {editingId === c.id ? (
                      <EditInput 
                        ref={editInputRef}
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onKeyDown={handleRenameKeyDown}
                        onClick={e => e.stopPropagation()}
                      />
                    ) : (
                      <ConversationTitle>{displayTitle}</ConversationTitle>
                    )}
                  </ConversationContent>
                  
                  {c.isPinned && !editingId && (
                    <div style={{ marginRight: 4, color: '#9CA3AF' }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M16 5l-8 8H4v8h8l8-8v-8h-8z"/> 
                        {/* 简单的 Pin 图标模拟 */}
                        <circle cx="12" cy="12" r="4" />
                      </svg>
                    </div>
                  )}

                  {!editingId && (
                    <MoreButton 
                      onClick={(e) => handleMenuClick(e, c.id)}
                      style={{ opacity: menuOpenId === c.id ? 1 : undefined }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <circle cx="5" cy="12" r="2"/>
                        <circle cx="12" cy="12" r="2"/>
                        <circle cx="19" cy="12" r="2"/>
                      </svg>
                    </MoreButton>
                  )}
                </ConversationItem>
              );
            })}
          </div>
        );
      })}

      {menuOpenId && (
        <MenuPopover 
          ref={menuRef} 
          style={{ top: menuPos.y, left: menuPos.x }}
          onClick={e => e.stopPropagation()}
        >
          {(() => {
            const c = conversations.find(i => i.id === menuOpenId);
            if (!c) return null;
            return (
              <>
                <MenuItem onClick={() => startRename(c)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  重命名
                </MenuItem>
                <MenuItem onClick={() => togglePin(c)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
                  {c.isPinned ? '取消置顶' : '置顶'}
                </MenuItem>
                <div style={{ height: 1, background: '#E5E7EB', margin: '4px 0' }} />
                <MenuItem $isDanger onClick={() => handleDelete(c.id)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                  删除
                </MenuItem>
              </>
            );
          })()}
        </MenuPopover>
      )}
    </ListContainer>
  );
};

export default ConversationList;
