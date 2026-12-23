import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../services/api'
import styled from 'styled-components'

interface UserProfileModalProps {
  isOpen: boolean
  onClose: () => void
}

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease;

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
`

const ModalContainer = styled.div`
  background: white;
  border-radius: 16px;
  width: 90%;
  max-width: 440px;
  max-height: 90vh;
  overflow: hidden;
  animation: slideUp 0.3s ease;

  @keyframes slideUp {
    from { 
      opacity: 0;
      transform: translateY(20px);
    }
    to { 
      opacity: 1;
      transform: translateY(0);
    }
  }
`

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid #f0f0f0;

  h2 {
    font-size: 18px;
    font-weight: 600;
    color: #1f2937;
    margin: 0;
  }

  .close-btn {
    width: 32px;
    height: 32px;
    border: none;
    background: #f3f4f6;
    border-radius: 8px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;

    &:hover {
      background: #e5e7eb;
    }

    svg {
      width: 16px;
      height: 16px;
      color: #6b7280;
    }
  }
`

const TabContainer = styled.div`
  display: flex;
  border-bottom: 1px solid #f0f0f0;
`

const Tab = styled.button<{ $active: boolean }>`
  flex: 1;
  padding: 14px 16px;
  border: none;
  background: ${props => props.$active ? '#f9fafb' : 'transparent'};
  font-size: 14px;
  font-weight: 500;
  color: ${props => props.$active ? '#3b82f6' : '#6b7280'};
  cursor: pointer;
  position: relative;
  transition: all 0.2s;

  &:hover {
    color: ${props => props.$active ? '#3b82f6' : '#374151'};
    background: ${props => props.$active ? '#f9fafb' : '#f9fafb'};
  }

  &::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: ${props => props.$active ? '#3b82f6' : 'transparent'};
    transition: all 0.2s;
  }
`

const TabContent = styled.div`
  padding: 24px;
`

const FormGroup = styled.div`
  margin-bottom: 20px;

  label {
    display: block;
    font-size: 14px;
    font-weight: 500;
    color: #374151;
    margin-bottom: 8px;
  }

  input {
    width: 100%;
    padding: 12px 14px;
    border: 1px solid #e5e7eb;
    border-radius: 10px;
    font-size: 14px;
    transition: all 0.2s;
    outline: none;

    &:focus {
      border-color: #3b82f6;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }

    &:disabled {
      background: #f9fafb;
      color: #9ca3af;
      cursor: not-allowed;
    }
  }

  .input-hint {
    font-size: 12px;
    color: #9ca3af;
    margin-top: 6px;
  }
`

const PasswordStrength = styled.div<{ $strength: number }>`
  display: flex;
  gap: 6px;
  margin-top: 8px;

  .strength-bar {
    flex: 1;
    height: 4px;
    border-radius: 2px;
    background: ${props => {
      const colors = ['#f3f4f6', '#fecaca', '#fde68a', '#bef264', '#86efac']
      return colors[props.$strength] || colors[0]
    }};
    transition: all 0.3s;
  }
`

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 28px;
`

const Button = styled.button<{ $variant?: 'primary' | 'secondary' }>`
  flex: 1;
  padding: 12px 20px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;

  ${props => props.$variant === 'primary' ? `
    background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
    color: white;

    &:hover:not(:disabled) {
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
    }
  ` : `
    background: #f3f4f6;
    color: #374151;

    &:hover:not(:disabled) {
      background: #e5e7eb;
    }
  `}

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`

const Message = styled.div<{ $type: 'success' | 'error' }>`
  padding: 12px 14px;
  border-radius: 8px;
  font-size: 14px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;

  ${props => props.$type === 'success' ? `
    background: #ecfdf5;
    color: #059669;
    border: 1px solid #a7f3d0;
  ` : `
    background: #fef2f2;
    color: #dc2626;
    border: 1px solid #fecaca;
  `}

  svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
  }
`

const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 12px;
  margin-bottom: 24px;

  .avatar {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
    color: white;
    font-size: 18px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .info {
    flex: 1;

    .name {
      font-size: 16px;
      font-weight: 600;
      color: #1f2937;
    }

    .username {
      font-size: 13px;
      color: #6b7280;
      margin-top: 2px;
    }
  }
`

type TabType = 'profile' | 'password'

const UserProfileModal: React.FC<UserProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, refreshProfile } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('profile')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  
  const [profileForm, setProfileForm] = useState({
    displayName: user?.displayName || ''
  })

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const [passwordStrength, setPasswordStrength] = useState(0)

  useEffect(() => {
    if (isOpen && user) {
      setProfileForm({ displayName: user.displayName || '' })
    }
  }, [isOpen, user])

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [message])

  const checkPasswordStrength = (password: string): number => {
    let strength = 0
    if (password.length >= 8) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/[a-z]/.test(password)) strength++
    if (/[0-9]/.test(password)) strength++
    if (/[^A-Za-z0-9]/.test(password)) strength++
    return Math.min(strength, 4)
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPasswordForm(prev => ({ ...prev, [name]: value }))
    if (name === 'newPassword') {
      setPasswordStrength(checkPasswordStrength(value))
    }
  }

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage(null)

    try {
      await api.put('/auth/profile', {
        displayName: profileForm.displayName
      })
      await refreshProfile()
      setMessage({ type: 'success', text: '显示名称修改成功！' })
    } catch (error: any) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.error || '修改失败，请重试' 
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage(null)

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage({ type: 'error', text: '两次输入的密码不一致' })
      setIsLoading(false)
      return
    }

    if (passwordForm.newPassword.length < 6) {
      setMessage({ type: 'error', text: '新密码长度至少为6位' })
      setIsLoading(false)
      return
    }

    try {
      await api.put('/auth/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      })
      setMessage({ type: 'success', text: '密码修改成功！' })
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      })
      setPasswordStrength(0)
    } catch (error: any) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.error || '修改失败，请检查当前密码是否正确' 
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setMessage(null)
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    setPasswordStrength(0)
    onClose()
  }

  const getAvatarText = () => {
    if (user?.displayName) return user.displayName.charAt(0)
    if (user?.username) return user.username.charAt(0)
    return '用'
  }

  if (!isOpen) return null

  return (
    <Overlay onClick={handleClose}>
      <ModalContainer onClick={e => e.stopPropagation()}>
        <ModalHeader>
          <h2>个人设置</h2>
          <button className="close-btn" onClick={handleClose}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </ModalHeader>

        <TabContainer>
          <Tab 
            $active={activeTab === 'profile'} 
            onClick={() => setActiveTab('profile')}
          >
            修改名称
          </Tab>
          <Tab 
            $active={activeTab === 'password'} 
            onClick={() => setActiveTab('password')}
          >
            修改密码
          </Tab>
        </TabContainer>

        <TabContent>
          {message && (
            <Message $type={message.type}>
              {message.type === 'success' ? (
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              {message.text}
            </Message>
          )}

          {activeTab === 'profile' && (
            <form onSubmit={handleProfileSubmit}>
              <UserInfo>
                <div className="avatar">{getAvatarText()}</div>
                <div className="info">
                  <div className="name">{user?.displayName || user?.username}</div>
                  <div className="username">用户名: {user?.username}</div>
                </div>
              </UserInfo>

              <FormGroup>
                <label htmlFor="displayName">显示名称</label>
                <input
                  type="text"
                  id="displayName"
                  name="displayName"
                  value={profileForm.displayName}
                  onChange={e => setProfileForm(prev => ({ ...prev, displayName: e.target.value }))}
                  placeholder="请输入显示名称"
                />
                <p className="input-hint">显示名称将用于页面展示</p>
              </FormGroup>

              <ButtonGroup>
                <Button type="button" $variant="secondary" onClick={handleClose}>
                  取消
                </Button>
                <Button type="submit" $variant="primary" disabled={isLoading}>
                  {isLoading ? '保存中...' : '保存'}
                </Button>
              </ButtonGroup>
            </form>
          )}

          {activeTab === 'password' && (
            <form onSubmit={handlePasswordSubmit}>
              <FormGroup>
                <label htmlFor="currentPassword">当前密码</label>
                <input
                  type="password"
                  id="currentPassword"
                  name="currentPassword"
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordChange}
                  placeholder="请输入当前密码"
                  autoComplete="off"
                />
              </FormGroup>

              <FormGroup>
                <label htmlFor="newPassword">新密码</label>
                <input
                  type="password"
                  id="newPassword"
                  name="newPassword"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                  placeholder="请输入新密码"
                  autoComplete="new-password"
                />
                <PasswordStrength $strength={passwordStrength}>
                  <div className="strength-bar" />
                  <div className="strength-bar" />
                  <div className="strength-bar" />
                  <div className="strength-bar" />
                </PasswordStrength>
                <p className="input-hint">密码长度至少6位，建议包含字母和数字</p>
              </FormGroup>

              <FormGroup>
                <label htmlFor="confirmPassword">确认新密码</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordChange}
                  placeholder="请再次输入新密码"
                  autoComplete="new-password"
                />
              </FormGroup>

              <ButtonGroup>
                <Button type="button" $variant="secondary" onClick={handleClose}>
                  取消
                </Button>
                <Button type="submit" $variant="primary" disabled={isLoading}>
                  {isLoading ? '修改中...' : '修改密码'}
                </Button>
              </ButtonGroup>
            </form>
          )}
        </TabContent>
      </ModalContainer>
    </Overlay>
  )
}

export default UserProfileModal
