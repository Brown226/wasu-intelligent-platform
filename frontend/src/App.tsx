/**
 * @file App.tsx
 * @description 应用程序主组件，定义路由结构和全局状态提供者
 * 
 * @component App
 * @purpose 作为应用程序的根组件，整合路由、状态管理和全局上下文
 * 
 * @features
 * - 路由管理：配置应用程序的所有路由
 * - 状态管理：集成Redux store
 * - 认证上下文：提供全局认证状态
 * - 权限上下文：提供全局权限管理
 * - 路由保护：实现受保护的路由访问
 * - 布局结构：定义应用程序的整体布局
 * 
 * @routes
 * - /login: 登录页面
 * - /register: 注册页面
 * - /DashboardHome: 仪表板页面（受保护）
 * - /admin: 管理后台页面（受保护）
 * - /*: 404页面
 * 
 * @dependencies
 * - React Router: 路由管理
 * - Redux: 全局状态管理
 * - AuthContext: 认证上下文
 * - PermissionContext: 权限上下文
 * - ProtectedRoute: 路由保护组件
 * - MainLayout: 主布局组件
 * - 各种页面组件
 * 
 * @usage
 * ```tsx
 * // 在main.tsx中渲染
 * import App from './App'
 * 
 * ReactDOM.createRoot(document.getElementById('root')!).render(
 *   <React.StrictMode>
 *     <App />
 *   </React.StrictMode>
 * )
 * ```
 * 
 * @notes
 * - 使用嵌套路由结构，受保护的路由共享MainLayout
 * - 所有路由都包裹在Provider、AuthProvider和PermissionProvider中
 * - 使用React.StrictMode进行开发时的额外检查
 * - 404页面使用通配符路由匹配所有未定义路径
 * - 受保护的路由需要用户认证才能访问
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './store/store';
import { AuthProvider } from './contexts/AuthContext';
import { PermissionProvider } from './contexts/PermissionContext';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import MainLayout from './components/Layout/MainLayout';
import LoginForm from './components/Auth/LoginForm';
import RegisterForm from './components/Auth/RegisterForm';
import AdminPage from './pages/AdminPage';
import NewDashboardPage from './pages/NewDashboardPage';
import AssistantChatPage from './pages/AssistantChatPage';
import './index.css';

function App() {
  return (
    <Provider store={store}>
      <AuthProvider>
        <PermissionProvider>
          <Router>
            <Routes>
              <Route path="/login" element={<LoginForm />} />
              <Route path="/register" element={<RegisterForm />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <MainLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<NewDashboardPage />} />
                <Route path="/new-dashboard" element={<NewDashboardPage />} />
                <Route path="/assistant/:id" element={<AssistantChatPage />} />
                <Route path="/admin/*" element={<AdminPage />} />
              </Route>
            </Routes>
          </Router>
        </PermissionProvider>
      </AuthProvider>
    </Provider>
  );
}

export default App;