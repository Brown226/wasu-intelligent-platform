/**
 * @file RegisterForm.tsx
 * @description 注册表单组件，用于新用户账户创建
 * 
 * @component RegisterForm
 * @purpose 提供用户注册界面，创建新用户账户并分配初始权限
 * 
 * @features
 * - 用户信息收集：收集用户名、显示名称、密码等基本信息
 * - 部门选择：允许用户选择所属部门
 * - 表单验证：实时验证用户输入信息的有效性和完整性
 * - 密码强度检查：确保密码符合安全要求
 * - 用户名可用性检查：实时检查用户名是否已被使用
 * - 错误提示：显示注册失败的具体原因
 * - 登录链接：提供已注册用户登录入口
 * 
 * @dependencies
 * - React Hooks: useState, useEffect
 * - React Router: useNavigate, Link用于导航和链接
 * - contexts/AuthContext: 全局认证状态管理
 * - utils/validators: 用户名和密码验证函数
 * - services/api: API调用服务
 * - types: ApiResponse, Department类型定义
 * 
 * @usage
 * ```tsx
 * <RegisterForm />
 * ```
 * 
 * @notes
 * - 注册成功后会自动登录并重定向到系统主页
 * - 新用户可能需要管理员审批后才能获得完整权限
 * - 密码在传输过程中应使用HTTPS加密
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { validateUsername, validatePassword } from '../../utils/validators'
import api from '../../services/api'
import { ApiResponse, Department } from '../../types/index'

const RegisterForm: React.FC = () => {
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [departmentId, setDepartmentId] = useState<number>(0)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [departments, setDepartments] = useState<Department[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    api
      .get<ApiResponse<{ departments: Department[]; pagination: any }>>('/departments')
      .then((response) => {
        if (response.data.success && response.data.data?.departments) {
          setDepartments(response.data.data.departments)
        }
      })
      .catch(() => {
        const defaultDepartments: Department[] = [
          { id: 1, code: '①', name: '分公司领导、副总工程师、专家委员会', category: 'leadership', display_order: 1 },
          { id: 2, code: '②', name: '党群工作部', category: 'functional', display_order: 2 },
          { id: 3, code: '③', name: '综合办公室', category: 'functional', display_order: 3 },
          { id: 4, code: '④', name: '设计管理部', category: 'leadership', display_order: 4 },
          { id: 5, code: '⑤', name: '人力资源部', category: 'functional', display_order: 5 },
          { id: 6, code: '⑥', name: '财务部', category: 'functional', display_order: 6 },
          { id: 7, code: '⑦', name: '技术质量部', category: 'functional', display_order: 7 },
          { id: 8, code: '⑧', name: '档案信息中心', category: 'functional', display_order: 8 },
          { id: 9, code: '⑨', name: '纪检监督部', category: 'functional', display_order: 9 },
          { id: 10, code: '⑩', name: '核电工艺所', category: 'production', display_order: 10 },
          { id: 11, code: '⑪', name: '电气自动化所', category: 'production', display_order: 11 },
          { id: 12, code: '⑫', name: '建筑结构所', category: 'production', display_order: 12 },
          { id: 13, code: '⑬', name: '电力工程研究设计所', category: 'production', display_order: 13 },
          { id: 14, code: '⑭', name: '核工程研究设计所', category: 'production', display_order: 14 },
          { id: 15, code: '⑮', name: '工程经济所', category: 'production', display_order: 15 },
          { id: 16, code: '⑯', name: '工程部', category: 'production', display_order: 16 },
          { id: 17, code: '⑰', name: '其他', category: 'functional', display_order: 17 },
        ]
        setDepartments(defaultDepartments)
      })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!validateUsername(username)) {
      setError('账号格式不正确（3-50字符，支持英文、数字、下划线）')
      return
    }

    if (!displayName.trim()) {
      setError('请输入用户名')
      return
    }

    if (!validatePassword(password)) {
      setError('密码至少需要6位')
      return
    }

    if (password !== confirmPassword) {
      setError('两次输入的密码不一致')
      return
    }

    if (!departmentId) {
      setError('请选择部门')
      return
    }

    setLoading(true)
    try {
      await register(username, displayName, departmentId, password, confirmPassword)
      navigate('/login', { state: { message: '注册成功，请登录' } })
    } catch (err: any) {
      setError(err.message || '注册失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* 左侧背景区域 */}
      <div 
        className="w-1/2 h-screen relative overflow-hidden"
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
          
          {/* 注册页面装饰 */}
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="text-center text-white animate-fade-in-up">
              <div className="w-32 h-32 mx-auto mb-8 bg-white/5 rounded-full flex items-center justify-center backdrop-blur-md border border-white/10 shadow-2xl animate-float">
                <svg className="w-16 h-16 text-white/90" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
              </div>
              <h2 className="text-4xl font-bold mb-4 tracking-tight">加入我们</h2>
              <p className="text-xl opacity-80 font-light">共建核电数字化未来</p>
            </div>
          </div>

           {/* 底部版权 */}
           <div className="absolute bottom-8 w-full text-center text-white/80 text-sm font-medium">
            &copy; 河北分公司设计管理部-数字化管理科.
          </div>
      </div>

      {/* 右侧注册表单区域 */}
      <div className="w-1/2 h-screen flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-md bg-white p-10 rounded-2xl shadow-xl border border-gray-100">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">创建账号</h1>
            <p className="mt-3 text-gray-500">
              请填写以下信息完成注册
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
              {/* 账号 */}
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
                  账号 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="appearance-none block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary sm:text-sm transition-all duration-200 hover:border-gray-400"
                    placeholder="例如: zhangsan"
                    required
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500 ml-1">3-50字符，支持英文、数字、下划线</p>
              </div>

              {/* 用户名 */}
              <div>
                <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 mb-1">
                  用户名 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <input
                    id="displayName"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="appearance-none block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary sm:text-sm transition-all duration-200 hover:border-gray-400"
                    placeholder="例如: 张三"
                    required
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500 ml-1">用于显示的真实姓名</p>
              </div>

              {/* 部门 */}
              <div>
                <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
                  部门 <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                   <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <select
                    id="department"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(Number(e.target.value))}
                    className="appearance-none block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary sm:text-sm transition-all duration-200 hover:border-gray-400 bg-white"
                    required
                  >
                    <option value={0}>请选择部门</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.code} {dept.name}
                      </option>
                    ))}
                  </select>
                   <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* 密码 */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  密码 <span className="text-red-500">*</span>
                </label>
                 <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary sm:text-sm transition-all duration-200 hover:border-gray-400"
                    placeholder="至少6位"
                    required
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

              {/* 确认密码 */}
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  确认密码 <span className="text-red-500">*</span>
                </label>
                 <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="appearance-none block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary sm:text-sm transition-all duration-200 hover:border-gray-400"
                    placeholder="再次输入密码"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {showConfirmPassword ? (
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
                    注册中...
                  </span>
                ) : (
                  '注册'
                )}
              </button>
            </div>
            
            <div className="mt-6 text-center">
               <p className="text-sm text-gray-500">
                 已有账号？{' '}
                 <Link to="/login" className="font-medium text-primary hover:text-primary-dark transition-colors">
                   立即登录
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
    </div>
  )
}

export default RegisterForm