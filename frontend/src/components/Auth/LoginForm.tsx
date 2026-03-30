/**
 * @file LoginForm.tsx
 * @description 登录表单组件，用于用户身份验证和系统访问
 * 
 * @component LoginForm
 * @purpose 提供用户登录界面，验证用户身份并授予系统访问权限
 * 
 * @features
 * - 用户名/密码登录：支持传统的用户名密码登录方式
 * - 表单验证：实时验证用户输入的用户名和密码格式
 * - 记住登录状态：支持记住用户登录凭据，下次自动填充
 * - 错误提示：显示登录失败的具体原因
 * - 登录状态管理：与全局认证状态同步
 * - 注册链接：提供新用户注册入口
 * 
 * @dependencies
 * - React Hooks: useState, useEffect
 * - React Router: useNavigate, Link用于导航和链接
 * - contexts/AuthContext: 全局认证状态管理
 * - utils/constants: CREDENTIALS_KEY常量定义
 * - utils/validators: 用户名和密码验证函数
 * 
 * @usage
 * ```tsx
 * <LoginForm />
 * ```
 * 
 * @notes
 * - 登录成功后会重定向到系统主页或用户之前访问的页面
 * - 密码在传输过程中应使用HTTPS加密
 * - 登录失败次数过多可能会触发账户锁定机制
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { CREDENTIALS_KEY } from '../../utils/constants'
import { validateUsername, validatePassword } from '../../utils/validators'

const LoginForm: React.FC = () => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    // 自动填充保存的凭据
    const saved = localStorage.getItem(CREDENTIALS_KEY)
    if (saved) {
      try {
        const credentials = JSON.parse(saved)
        setUsername(credentials.username || '')
        setPassword(credentials.password || '')
      } catch (error) {
        console.error('解析保存的凭据失败:', error)
      }
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!validateUsername(username)) {
      setError('账号格式不正确（3-50字符，支持英文、数字、下划线）')
      return
    }

    if (!validatePassword(password)) {
      setError('密码至少需要6位')
      return
    }

    setLoading(true)
    try {
      await login(username, password)
      window.dispatchEvent(new CustomEvent('auth:login_success'))
      navigate('/')
    } catch (err: any) {
      setError(err.message || '登录失败，请检查账号和密码')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* 左侧背景区域 - 移动端隐藏 */}
      <div 
        className="hidden md:block md:w-1/2 h-screen relative overflow-hidden"
        style={{ 
          backgroundImage: 'url(/images/nuclear-background.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* 渐变遮罩 */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary-dark/50 via-primary/40 to-primary-light/30 backdrop-blur-sm"></div>
          
          {/* 左上角企业标识 */}
          <div className="absolute top-12 left-12 text-white z-10 animate-fade-in-down">
            <div className="flex items-center space-x-4">
              {/* CNPE Logo */}
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/20 shadow-xl">
                <img 
                  src="/images/logo.jpg" 
                  alt="CNPE Logo" 
                  className="w-10 h-10 object-contain"
                />
              </div>
              <div>
                <div className="text-3xl font-bold tracking-wide">中国核电工程有限公司河北分公司</div>
                <div className="text-base opacity-80 font-light tracking-widest">CNPE Hebei Branch</div>
              </div>
            </div>
          </div>
          
          {/* 核电工程元素装饰 */}
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="text-center text-white animate-fade-in-up">
              <div className="w-32 h-32 mx-auto mb-8 bg-white/5 rounded-full flex items-center justify-center backdrop-blur-md border border-white/10 shadow-2xl animate-float">
                <svg className="w-16 h-16 text-white/90" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
              </div>
              <h2 className="text-4xl font-bold mb-4 tracking-tight">安全可靠</h2>
              <p className="text-xl opacity-80 font-light">核电工程数字化管理平台</p>
            </div>
          </div>
          
          {/* 底部版权 */}
          <div className="absolute bottom-8 w-full text-center text-white/70 text-sm font-medium">
            &copy; 河北分公司设计管理部-数字化管理科.
          </div>
          
      </div>

      {/* 右侧登录表单区域 - 移动端全宽 */}
      <div className="w-full md:w-1/2 h-screen flex flex-col items-center justify-center p-4 sm:p-8">
        {/* Logo - 登录框上方 */}
        <div className="mb-6">
          <img 
            src="/images/logo-name.png" 
            alt="华数智能" 
            className="h-20 object-contain"
          />
        </div>
        
        <div className="w-full max-w-md bg-white p-10 rounded-2xl shadow-xl border border-gray-100">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">欢迎回来</h1>
            <p className="mt-3 text-gray-500">
              请使用您的账号登录系统
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-md animate-shake">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-5">
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
                  账号
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    aria-required="true"
                    aria-label="账号"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="appearance-none block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary sm:text-sm transition-all duration-200 hover:border-gray-400"
                    placeholder="请输入您的账号"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  密码
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    aria-required="true"
                    aria-label="密码"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary sm:text-sm transition-all duration-200 hover:border-gray-400"
                    placeholder="请输入密码"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {showPassword ? (
                      <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-600 cursor-pointer select-none">
                  记住我
                </label>
              </div>

              <div className="text-sm">
                <button 
                  type="button"
                  onClick={() => setShowForgotPasswordModal(true)}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
                  className="font-medium text-primary hover:text-primary-dark transition-colors bg-transparent border-none p-0 text-left cursor-pointer"
                >
                  忘记密码?
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className={`group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-xl text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-all duration-200 transform active:scale-[0.98] shadow-lg shadow-primary/30 ${
                  loading ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                {loading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    登录中...
                  </span>
                ) : (
                  '登录'
                )}
              </button>
            </div>
            
            <div className="mt-6 text-center">
               <p className="text-sm text-gray-500">
                 还没有账号？{' '}
                 <Link to="/register" className="font-medium text-primary hover:text-primary-dark transition-colors">
                   立即注册
                 </Link>
               </p>
            </div>
          </form>

          {/* 版本标识 */}
          <div className="absolute bottom-4 right-4 text-gray-400 text-xs font-mono">
            v1.0.0
          </div>
        </div>
      </div>

      {/* 忘记密码弹窗 */}
      {showForgotPasswordModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 animate-scale-in">
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900">忘记密码</h2>
              <p className="text-sm text-gray-500 mt-1">密码重置说明</p>
            </div>
            
            <div className="space-y-4">
              <p className="text-gray-600 leading-relaxed">
                可进行密码重置，如需请联系 <span className="font-semibold text-primary">数字化管理科-田科达</span>。
              </p>
              
              <div className="pt-4">
                <button
                  onClick={() => setShowForgotPasswordModal(false)}
                  className="w-full py-3 px-4 bg-primary hover:bg-primary-dark text-white font-medium rounded-xl transition-all duration-200 transform active:scale-[0.98] shadow-md hover:shadow-lg"
                >
                  知道了
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default LoginForm

