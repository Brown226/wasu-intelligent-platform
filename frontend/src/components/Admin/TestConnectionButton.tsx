import React, { useState } from 'react'
import adminService from '../../services/adminService'

interface TestConnectionButtonProps {
  assistantId: string
  onStatusChange?: () => void
}

const TestConnectionButton: React.FC<TestConnectionButtonProps> = ({ assistantId, onStatusChange }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleTestConnection = async () => {
    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const result = await adminService.triggerTestConnection(assistantId)
      
      if (result.success) {
        setSuccess('连接测试成功！')
      } else {
        setError(`连接失败: ${result.error || '未知错误'}`)
      }
      onStatusChange?.()
    } catch (e: any) {
      let errorMessage = e.message
      if (e.response && e.response.data && e.response.data.error) {
        errorMessage = e.response.data.error
      }
      setError(`请求失败: ${errorMessage}`)
      onStatusChange?.()
    } finally {
      setLoading(false)
      // 3秒后清除通知
      setTimeout(() => {
        setError(null)
        setSuccess(null)
      }, 3000)
    }
  }

  return (
    <div className="relative">
      <button
        onClick={handleTestConnection}
        disabled={loading}
        className={`flex items-center text-primary hover:text-primary-dark bg-primary/10 hover:bg-primary/20 p-2 rounded-lg transition-colors ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
        title="测试连接"
      >
        <svg 
          className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} 
          fill="none" 
          viewBox="0 0 24 24" 
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        {loading && <span className="ml-2 text-sm">测试中...</span>}
      </button>

      {/* 错误通知 */}
      {error && (
        <div className="absolute right-0 top-full mt-2 bg-red-50 text-red-700 border border-red-200 rounded-lg px-3 py-2 text-sm shadow-md z-10">
          {error}
        </div>
      )}

      {/* 成功通知 */}
      {success && (
        <div className="absolute right-0 top-full mt-2 bg-green-50 text-green-700 border border-green-200 rounded-lg px-3 py-2 text-sm shadow-md z-10">
          {success}
        </div>
      )}
    </div>
  )
}

export default TestConnectionButton
