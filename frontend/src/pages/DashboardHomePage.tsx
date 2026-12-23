/**
 * @file DashboardHome.tsx
 * @description 仪表板主页组件，提供智能助手的选择和使用界面
 * 
 * @component DashboardHome
 * @purpose 作为应用程序的主要界面，允许用户选择和使用不同的智能助手
 * 
 * @features
 * - 侧边栏助手列表：显示一级和二级智能助手
 * - 侧边栏展开/折叠：支持切换侧边栏显示状态
 * - 权限管理：只显示用户可访问的助手
 * - 聊天界面集成：支持内置聊天助手
 * - 外部助手嵌入：通过iframe嵌入外部助手
 * - 动态加载：根据选择的一级助手加载对应的二级助手
 * - 响应式设计：适配不同屏幕尺寸
 * - 加载状态管理：显示数据加载中状态
 * 
 * @dependencies
 * - React Hooks: useState, useEffect用于状态管理和副作用处理
 * - types: PrimaryAssistant, SecondaryAssistant类型定义
 * - services/assistantService: 助手服务
 * - contexts/PermissionContext: 权限上下文
 * - components/Chat/ChatInterface/ChatInterface: 聊天界面组件
 * 
 * @usage
 * ```tsx
 * // 在DashboardPage中使用
 * <DashboardHome />
 * ```
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2025-12-15
 */

import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { PrimaryAssistant, SecondaryAssistant } from '../types'
import assistantService from '../services/assistantService'
import { usePermission } from '../contexts/PermissionContext'
import ChatInterface from '../components/Chat/ChatInterface/ChatInterface'

/**
 * 仪表板主页组件
 * 提供智能助手的选择和使用界面
 */
const DashboardHome: React.FC = () => {
  const navigate = useNavigate()
  
  /**
   * 二级助手列表
   * 存储当前选中一级助手下的所有二级助手
   */
  const [secondaryAssistants, setSecondaryAssistants] = useState<SecondaryAssistant[]>([])
  
  /**
   * 当前选中的一级助手ID
   * null表示未选择任何一级助手
   */
  const [selectedPrimaryId, setSelectedPrimaryId] = useState<string | null>(null)
  
  /**
   * 当前选中的二级助手ID
   * null表示未选择任何二级助手
   */
  const [selectedSecondaryId, setSelectedSecondaryId] = useState<string | null>(null)
  
  /**
   * 本地加载状态
   * 用于表示正在加载二级助手数据
   */
  const [loading, setLoading] = useState(true)
  
  /**
   * 侧边栏展开状态
   * true: 展开状态，显示完整的助手名称和描述
   * false: 折叠状态，只显示助手图标
   */
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true)
  
  /**
   * 使用权限上下文获取可访问的一级助手
   * - accessibleAssistants: 用户可访问的一级助手列表
   * - permissionLoading: 权限数据加载状态
   * - refresh: 刷新权限数据的函数
   */
  const { accessibleAssistants, loading: permissionLoading, refresh } = usePermission()
  
  /**
   * 合并加载状态
   * 当权限数据加载或二级助手数据加载时，显示加载状态
   */
  const isLoading = loading || permissionLoading

  /**
   * 监听可访问助手列表和权限加载状态变化
   * 当可访问助手列表变化时，自动选择第一个助手
   * 当权限加载完成后，更新本地加载状态
   */
  useEffect(() => {
    console.log('DashboardHomePage - accessibleAssistants:', accessibleAssistants)
    console.log('DashboardHomePage - permissionLoading:', permissionLoading)
    
    // 当权限加载完成后，更新本地加载状态
    if (!permissionLoading) {
      setLoading(false)
    }
  }, [permissionLoading])

  /**
   * 监听可访问助手列表变化，自动选择第一个助手
   * 分离这个逻辑避免循环依赖
   */
  useEffect(() => {
    // 当可访问助手列表变化时，自动选择第一个助手
    if (accessibleAssistants.length > 0 && !selectedPrimaryId) {
      setSelectedPrimaryId(accessibleAssistants[0].id)
      setSelectedSecondaryId(null) // 重置选中的二级助手
    }
  }, [accessibleAssistants, selectedPrimaryId])

  /**
   * 监听选中的一级助手ID变化
   * 当选中的一级助手变化时，获取对应的二级助手
   */
  useEffect(() => {
    /**
     * 获取二级助手列表
     * 当选中的一级助手变化时，调用API获取对应的二级助手
     */
    const fetchSecondaryAssistants = async () => {
      if (selectedPrimaryId) {
        // 如果侧边栏收起，点击一级助手时自动展开
        if (!isSidebarExpanded) {
          setIsSidebarExpanded(true)
        }

        try {
          const response = await assistantService.getSecondaryAssistants(selectedPrimaryId)
          setSecondaryAssistants(response || [])
          setSelectedSecondaryId(null) // 重置选中的二级助手
        } catch (error) {
          console.error('获取二级助手失败:', error)
          setSecondaryAssistants([])
          setSelectedSecondaryId(null)
        }
      } else {
        setSecondaryAssistants([])
        setSelectedSecondaryId(null)
      }
    }

    fetchSecondaryAssistants()
  }, [selectedPrimaryId])

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-64px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-64px)] overflow-hidden bg-background">
      {/* 左侧助手列表 */}
      <div 
        className={`bg-white border-r border-gray-200 flex flex-col shadow-sm z-10 transition-all duration-300 ease-in-out ${
          isSidebarExpanded ? 'w-64 md:w-80 opacity-100' : 'w-20'
        }`}
      >
        <div className={`p-4 flex items-center ${isSidebarExpanded ? 'justify-between' : 'justify-center'} bg-gray-50/50`}>
          {isSidebarExpanded && (
            <h2 className="text-lg font-bold text-gray-800 flex items-center whitespace-nowrap overflow-hidden">
              <svg className="w-5 h-5 mr-2 text-primary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
              智能助手库
            </h2>
          )}
          
          <div className="flex items-center gap-1">
            {isSidebarExpanded && (
              <button 
                onClick={async () => {
                  await refresh();
                }} 
                className="p-2 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-full transition-all duration-200"
                disabled={isLoading}
                title="刷新列表"
              >
                <svg className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            )}
            <button
              onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
              className="p-2 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-full transition-all duration-200"
              title={isSidebarExpanded ? "收起侧栏" : "展开侧栏"}
            >
              <svg className={`w-5 h-5 transition-transform duration-300 ${isSidebarExpanded ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>
          </div>
        </div>
        
        {/* 一级助手列表 */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
          {accessibleAssistants.map((primary) => (
            <div key={primary.id} className="transition-all duration-200">
              {/* 一级助手分类 - Card Style */}
              <button 
                className={`w-full flex items-center transition-all duration-200 rounded-xl border
                  ${isSidebarExpanded ? 'p-3 justify-between' : 'p-2 justify-center aspect-square'}
                  ${selectedPrimaryId === primary.id 
                    ? 'bg-white border-primary/20 shadow-md ring-1 ring-primary/5' 
                    : 'bg-white border-gray-100 hover:border-primary/20 hover:shadow-sm'}
                `}
                onClick={() => setSelectedPrimaryId(selectedPrimaryId === primary.id ? null : primary.id)}
                title={!isSidebarExpanded ? primary.name : ''}
              >
                <div className={`flex items-center ${isSidebarExpanded ? 'gap-3' : 'justify-center w-full'}`}>
                  {/* Icon */}
                  <div className={`
                    rounded-lg flex items-center justify-center font-bold text-white shadow-sm transition-all
                    ${isSidebarExpanded ? 'w-10 h-10 text-base' : 'w-8 h-8 text-sm'}
                    ${selectedPrimaryId === primary.id ? 'bg-primary' : 'bg-blue-400'}
                  `}>
                    {primary.name.charAt(0)}
                  </div>
                  
                  {isSidebarExpanded && (
                    <span className={`font-bold text-gray-700 ${selectedPrimaryId === primary.id ? 'text-primary' : ''}`}>
                      {primary.name}
                    </span>
                  )}
                </div>

                {isSidebarExpanded && (
                  <svg 
                    className={`w-4 h-4 transition-transform duration-200 text-gray-400 ${selectedPrimaryId === primary.id ? 'transform rotate-180 text-primary' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7 7" />
                  </svg>
                )}
              </button>
              
              {/* 二级助手列表 - Only visible when expanded */}
              {isSidebarExpanded && (
                <div className={`transition-all duration-300 ease-in-out overflow-hidden ${selectedPrimaryId === primary.id ? 'max-h-[500px] opacity-100 mt-2' : 'max-h-0 opacity-0'}`}>
                  <div className="bg-gray-50/50 rounded-lg p-2 space-y-1">
                    {secondaryAssistants.length > 0 ? (
                      secondaryAssistants.map((secondary) => (
                        <div 
                          key={secondary.id}
                          onClick={() => setSelectedSecondaryId(secondary.id)}
                          className={`
                            group flex items-center p-2.5 pl-3 rounded-lg cursor-pointer transition-all duration-200
                            ${selectedSecondaryId === secondary.id 
                              ? 'bg-white text-primary shadow-sm ring-1 ring-primary/10' 
                              : 'text-gray-600 hover:bg-white hover:text-gray-900 hover:shadow-sm'}
                          `}
                        >
                          <div className={`
                            w-7 h-7 rounded-md flex items-center justify-center mr-3 text-xs font-bold transition-colors
                            ${selectedSecondaryId === secondary.id ? 'bg-primary/10 text-primary' : 'bg-gray-200 text-gray-500 group-hover:bg-primary/5 group-hover:text-primary'}
                          `}>
                            {secondary.name.charAt(0)}
                          </div>
                          <span className="text-sm font-medium truncate">{secondary.name}</span>
                          {selectedSecondaryId === secondary.id && (
                            <svg className="w-4 h-4 ml-auto text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-sm text-gray-400 italic">
                        暂无助手
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      
      {/* 右侧内容区域 */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-gray-50/30 relative">
        {selectedSecondaryId ? (
          <div className="flex-1 overflow-hidden p-0 relative z-10">
            {(() => {
              const assistant = secondaryAssistants.find(s => s.id === selectedSecondaryId)
              if (!assistant) {
                return (
                  <div className="flex-1 flex items-center justify-center text-gray-400">
                    <div className="text-center">
                      <h3 className="text-xl font-medium text-gray-600 mb-2">助手信息加载中...</h3>
                      <p className="text-gray-500">请稍候，正在加载助手配置...</p>
                    </div>
                  </div>
                )
              }
              
              const mode = assistant.mode || 'embed'
              
              if (mode === 'chat') {
                return <ChatInterface assistantId={selectedSecondaryId} />
              }
              
              return (
                <iframe 
                  key={selectedSecondaryId} // 使用selectedSecondaryId作为key，确保切换时重新创建iframe
                  src={assistant.url || ''} 
                  className="w-full h-full border-0 bg-white"
                  title={assistant.name || '助手网页'}
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  allow="microphone"
                />
              )
            })()}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 relative z-10">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6 animate-pulse">
              <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-medium text-gray-600 mb-2">欢迎使用数字助手平台</h3>
            <p className="text-gray-500 max-w-md text-center">请在左侧选择一个智能助手开始工作。您可以点击一级分类展开查看更多具体助手。</p>
            <button 
              onClick={() => navigate('/new-dashboard')}
              className="mt-6 px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors shadow-md hover:shadow-lg"
            >
              查看新版界面设计
            </button>
          </div>
        )}
        
        {/* 背景装饰 */}
        {!selectedSecondaryId && (
          <>
            <div className="absolute top-0 right-0 -mt-20 -mr-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-80 h-80 bg-accent/5 rounded-full blur-3xl pointer-events-none"></div>
          </>
        )}
      </div>
    </div>
  )
}

export default DashboardHome