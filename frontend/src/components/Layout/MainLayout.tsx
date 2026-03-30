import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import UserProfileDropdown from './UserProfileDropdown'

const MainLayout: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="h-screen overflow-hidden bg-slate-50 text-gray-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 shrink-0">
          <div className="w-full px-2 py-2 flex items-center justify-between gap-6">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/new-dashboard')}>
              <img src="/images/logo.jpg" alt="华数智能" className="h-10 rounded-lg object-contain shadow-sm" />
              <div>
                <p className="text-sm text-gray-400 tracking-wider">HS AI</p>
                <h1 className="text-lg font-semibold">河北分公司华数智能平台</h1>
              </div>
            </div>

            <div className="flex-1 hidden md:flex items-center justify-center">
              <div className="bg-red-50 text-red-700 px-4 py-1.5 rounded-full text-sm font-medium shadow-sm">
                系统提示：内容由 AI 生成，仅供参考! 注意：禁止处理,存储和传递涉密敏感信息!
              </div>
            </div>

            <UserProfileDropdown />
          </div>
        </header>

      <main className="flex-1 overflow-hidden relative">
        {/* 对于根路径、DashboardHome页面和聊天页面使用全屏布局，其他页面使用限制宽度容器 */}
        {(() => {
          const path = location.pathname.toLowerCase().replace(/\/$/, '');
          const isFullScreen = path === '' || path === '/dashboardhome' || path === '/new-dashboard' || path.startsWith('/assistant/');
          
          return isFullScreen ? (
            <Outlet />
          ) : (
            <div className="h-full w-full overflow-y-auto px-6 py-6">
              <Outlet />
            </div>
          );
        })()}
      </main>
    </div>
  )
}

export default MainLayout
