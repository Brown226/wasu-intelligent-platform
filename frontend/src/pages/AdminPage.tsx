/**
 * @file AdminPage.tsx
 * @description 管理后台主页面组件，提供系统管理功能的入口和导航
 * 
 * @component AdminPage
 * @purpose 作为管理后台的主页面，整合所有管理功能模块，提供统一的访问入口
 * 
 * @features
 * - 路由管理：配置管理后台各功能模块的路由
 * - 功能导航：提供各管理模块的快速访问入口
 * - 响应式布局：适应不同屏幕尺寸的网格布局
 * - 视觉设计：现代化的卡片式设计，带有悬停效果和过渡动画
 * - 功能概览：每个功能模块都有清晰的描述和图标
 * - 面包屑导航：通过MainLayout提供面包屑导航
 * - 欢迎横幅：提供欢迎信息和功能概述
 * 
 * @modules
 * - 一级助手管理：配置系统的一级功能分类
 * - 二级助手管理：管理具体的助手工具和链接
 * - 部门权限配置：配置各部门对助手的访问权限
 * - 用户管理：查看和管理系统用户
 * - 登录日志：查看用户登录历史记录
 * - 对话日志：查看用户与AI助手的对话记录
 * - 工具管理：管理外部工具集成
 * - 数据分析：查看系统使用统计数据
 * - 部门管理：管理部门信息和层级结构
 * 
 * @dependencies
 * - React Router: Routes, Route, Link用于路由管理和导航
 * - components/Layout/MainLayout: 主布局组件
 * - components/Admin/*: 各种管理功能组件
 * - Tailwind CSS: 样式框架
 * 
 * @usage
 * ```tsx
 * // 在路由配置中使用
 * <Route path="/admin/*" element={<AdminPage />} />
 * 
 * // 各子路由会自动渲染对应的管理组件
 * // /admin/primary -> PrimaryAssistantManager
 * // /admin/secondary -> SecondaryAssistantManager
 * // /admin/permissions -> DepartmentPermissionMatrix
 * // /admin/users -> UserManagement
 * // /admin/logs -> LoginLogs
 * // /admin/conversation-logs -> ConversationLogs
 * // /admin/tools -> ToolManager
 * // /admin/analysis -> AnalysisPage
 * // /admin/departments -> DepartmentManager
 * ```
 * 
 * @notes
 * - 使用React Router的嵌套路由功能实现模块化管理
 * - 主页面采用网格布局，在不同屏幕尺寸下自动调整列数
 * - 每个功能卡片都有独特的颜色主题和图标，提高识别度
 * - 卡片具有悬停效果，提供良好的交互反馈
 * - 使用Tailwind CSS实现响应式设计和动画效果
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { Routes, Route, Link } from 'react-router-dom'
import PrimaryAssistantManager from '../components/Admin/PrimaryAssistantManager'
import SecondaryAssistantManager from '../components/Admin/SecondaryAssistantManager'
import DepartmentPermissionMatrix from '../components/Admin/DepartmentPermissionMatrix'
import UserManagement from '../components/Admin/UserManagement'
import LoginLogs from '../components/Admin/LoginLogs'
import ConversationLogs from '../components/Admin/ConversationLogs'
import ToolManager from '../components/Admin/ToolManager'
import AnalysisPage from '../components/Admin/AnalysisPage'
import HeatmapAnalysis from '../components/Admin/HeatmapAnalysis'
import KeywordsAnalysis from '../components/Admin/KeywordsAnalysis'

const AdminPage: React.FC = () => {
  return (
    <div className="w-full px-6 lg:px-8">
      <Routes>
        <Route path="primary/*" element={<PrimaryAssistantManager />} />
        <Route path="secondary/*" element={<SecondaryAssistantManager />} />
        <Route path="permissions/*" element={<DepartmentPermissionMatrix />} />
        <Route path="users/*" element={<UserManagement />} />
        <Route path="logs/*" element={<LoginLogs />} />
        <Route path="conversation-logs/*" element={<ConversationLogs />} />
        <Route path="tools/*" element={<ToolManager />} />
        <Route path="analysis/*" element={<AnalysisPage />} />
        <Route path="analysis/heatmap/*" element={<HeatmapAnalysis />} />
        <Route path="analysis/keywords/*" element={<KeywordsAnalysis />} />
        <Route
          index
          element={
            <div className="space-y-8 animate-fade-in-down">
              <div className="bg-gradient-to-r from-primary to-blue-600 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
                <div className="relative z-10">
                  <h1 className="text-3xl font-bold mb-2">管理后台</h1>
                  <p className="text-blue-100 opacity-90 max-w-2xl">
                    欢迎回来！这里是系统管理中心，您可以配置助手功能、管理用户权限、查看系统日志，以及进行其他系统设置。
                  </p>
                </div>
                <div className="absolute right-0 top-0 h-full w-1/3 bg-white/10 transform skew-x-12 translate-x-12"></div>
                <div className="absolute right-10 bottom-[-20px] h-32 w-32 bg-white/10 rounded-full blur-2xl"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                <Link
                  to="/admin/primary"
                  className="group bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-primary/30 transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 group-hover:text-primary transition-colors">一级助手管理</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed mt-auto">
                    配置系统的一级功能分类，管理其名称、描述及显示顺序。
                  </p>
                </Link>

                <Link
                  to="/admin/secondary"
                  className="group bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-emerald-500/30 transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 group-hover:text-emerald-600 transition-colors">二级助手管理</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed mt-auto">
                    管理具体的助手工具和链接，配置其所属分类及跳转地址。
                  </p>
                </Link>

                <Link
                  to="/admin/permissions"
                  className="group bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-purple-500/30 transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-xl group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 group-hover:text-purple-600 transition-colors">部门权限配置</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed mt-auto">
                    配置各部门对一级助手的访问权限，控制功能可见性。
                  </p>
                </Link>

                <Link
                  to="/admin/users"
                  className="group bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-orange-500/30 transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 bg-orange-50 text-orange-600 rounded-xl group-hover:bg-orange-600 group-hover:text-white transition-colors duration-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 group-hover:text-orange-600 transition-colors">用户管理</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed mt-auto">
                    查看系统用户列表，管理用户信息及部门归属。
                  </p>
                </Link>

                <Link
                  to="/admin/logs"
                  className="group bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-cyan-500/30 transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 bg-cyan-50 text-cyan-600 rounded-xl group-hover:bg-cyan-600 group-hover:text-white transition-colors duration-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 group-hover:text-cyan-600 transition-colors">登录日志</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed mt-auto">
                    查看用户登录历史记录，监控系统访问情况。
                  </p>
                </Link>

                <Link
                  to="/admin/conversation-logs"
                  className="group bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-indigo-500/30 transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 group-hover:text-indigo-600 transition-colors">对话日志</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed mt-auto">
                    查看用户与AI助手的对话记录，支持多平台筛选与查询。
                  </p>
                </Link>

                <Link
                  to="/admin/tools"
                  className="group bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-pink-500/30 transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 bg-pink-50 text-pink-600 rounded-xl group-hover:bg-pink-600 group-hover:text-white transition-colors duration-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 group-hover:text-pink-600 transition-colors">工具管理</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed mt-auto">
                    管理系统集成的外部工具，配置API连接和使用权限。
                  </p>
                </Link>

                <Link
                  to="/admin/analysis"
                  className="group bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-teal-500/30 transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 bg-teal-50 text-teal-600 rounded-xl group-hover:bg-teal-600 group-hover:text-white transition-colors duration-300">
                      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 group-hover:text-teal-600 transition-colors">数据分析</h3>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed mt-auto">
                    查看系统使用热力图、关键词分析和热门问题统计。
                  </p>
                </Link>
              </div>
            </div>
          }
        />
      </Routes>
    </div>
  )
}

export default AdminPage

