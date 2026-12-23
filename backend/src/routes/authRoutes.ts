import express from 'express'
import { Response } from 'express'
import bcrypt from 'bcryptjs'
import { generateToken } from '../utils/jwt.js'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { authenticate, AuthRequest } from '../middleware/authMiddleware.js'
import { getClientIP } from '../utils/getClientIP.js'

const router = express.Router()

export const login = async (req: express.Request, res: Response) => {
  try {
    console.log('收到登录请求:', req.body.username, 'from', req.ip)
    
    const { username, password } = req.body

    if (!username || !password) {
      throw createError('用户名和密码不能为空', 400)
    }

    const result = await query(
      `SELECT u.id, u.username, u.password_hash, u.department_id, u.is_active,
              u.display_name,
              d.name as department_name,
              COALESCE(ur.role, 'user') as role
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       WHERE u.username = $1`,
      [username]
    )

    console.log('查询结果:', result.rows.length, '条记录')
    
    if (result.rows.length === 0) {
      throw createError('该账号尚未注册，请先注册', 401)
    }

    const user = result.rows[0]
    
    console.log('用户信息:', {
      id: user.id,
      username: user.username,
      is_active: user.is_active,
      has_password: !!user.password_hash,
      display_name: user.display_name
    })

    console.log('调试: 输入密码长度:', password.length, '密码:', password)
    console.log('调试: 数据库密码哈希:', user.password_hash)
    
    if (!user.is_active) {
      throw createError('账号异常，无法登录！', 403)
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash)
    console.log('调试: 密码验证结果:', isPasswordValid)
    if (!isPasswordValid) {
      throw createError('密码错误，请重新输入', 401)
    }

    console.log('密码验证成功')
    
    const token = generateToken({ 
      userId: user.id,
      username: user.username,
      role: user.role
    })

    // 记录登录日志（非关键操作，失败不影响登录流程）
    try {
      const clientIP = getClientIP(req)
      await query(
        `INSERT INTO login_logs (user_id, ip_address, user_agent) 
         VALUES ($1, $2, $3)`,
        [user.id, clientIP, req.get('User-Agent')]
      )
      console.log('登录日志记录成功')
    } catch (logError) {
      console.error('登录日志记录失败:', logError)
    }

    const responseData = {
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.display_name || user.username,
          department: user.department_name,
          role: user.role
        }
      }
    }
    
    console.log('返回登录响应:', responseData)
    res.json(responseData)
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
    }
    return res.status(500).json({
      success: false,
      error: '登录失败'
    })
  }
}

export const register = async (req: express.Request, res: Response) => {
  try {
    const { username, displayName, departmentId, password, confirmPassword } = req.body

    if (!username || !password || !confirmPassword || !departmentId) {
      throw createError('所有字段都是必填的', 400)
    }

    if (password !== confirmPassword) {
      throw createError('密码确认不匹配', 400)
    }

    if (password.length < 6) {
      throw createError('密码长度至少为6位', 400)
    }

    const existingUser = await query(
      'SELECT id FROM users WHERE username = $1',
      [username]
    )

    if (existingUser.rows.length > 0) {
      throw createError('用户名已存在', 400)
    }

    const departmentExists = await query(
      'SELECT id FROM departments WHERE id = $1',
      [departmentId]
    )

    if (departmentExists.rows.length === 0) {
      throw createError('部门不存在', 400)
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const newUser = await query(
      `INSERT INTO users (username, display_name, password_hash, department_id) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, username, display_name, department_id, created_at`,
      [username, displayName, passwordHash, departmentId]
    )

    const user = newUser.rows[0]

    const departmentResult = await query(
      'SELECT name FROM departments WHERE id = $1',
      [departmentId]
    )

    const token = generateToken({ 
      userId: user.id,
      username: user.username,
      role: 'user'
    })

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          displayName: user.username,
          department: departmentResult.rows[0]?.name,
          role: 'user'
        }
      }
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
    }
    return res.status(500).json({
      success: false,
      error: '注册失败'
    })
  }
}

export const getProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      throw createError('未认证', 401)
    }

    const result = await query(
      `SELECT u.id, u.username, u.display_name, u.department_id, u.created_at, u.updated_at,
              d.name as department_name,
              COALESCE(ur.role, 'user') as role
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       WHERE u.id = $1`,
      [req.user.id]
    )

    if (result.rows.length === 0) {
      throw createError('用户不存在', 404)
    }

    const user = result.rows[0]

    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        displayName: user.display_name || user.username,
        department: user.department_name,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at
      }
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
    }
    return res.status(500).json({
      success: false,
      error: '获取用户信息失败'
    })
  }
}

export const logout = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      throw createError('未认证', 401)
    }

    await query(
      `UPDATE login_logs 
       SET logout_time = CURRENT_TIMESTAMP 
       WHERE user_id = $1 
       AND logout_time IS NULL 
       ORDER BY login_time DESC 
       LIMIT 1`,
      [req.user.id]
    )

    res.json({
      success: true,
      message: '退出登录成功'
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
    }
    return res.status(500).json({
      success: false,
      error: '退出登录失败'
    })
  }
}

export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      throw createError('未认证', 401)
    }

    const { displayName } = req.body

    if (!displayName || displayName.trim() === '') {
      throw createError('显示名称不能为空', 400)
    }

    if (displayName.length > 50) {
      throw createError('显示名称长度不能超过50个字符', 400)
    }

    await query(
      `UPDATE users SET display_name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [displayName.trim(), req.user.id]
    )

    const userResult = await query(
      `SELECT u.id, u.username, u.display_name, d.name as department_name,
              COALESCE(ur.role, 'user') as role
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       WHERE u.id = $1`,
      [req.user.id]
    )

    const user = userResult.rows[0]

    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        displayName: user.display_name || user.username,
        department: user.department_name,
        role: user.role
      }
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
    }
    return res.status(500).json({
      success: false,
      error: '更新用户信息失败'
    })
  }
}

export const updatePassword = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      throw createError('未认证', 401)
    }

    const { currentPassword, newPassword } = req.body

    if (!currentPassword || !newPassword) {
      throw createError('当前密码和新密码都是必填的', 400)
    }

    if (newPassword.length < 6) {
      throw createError('新密码长度至少为6位', 400)
    }

    const result = await query(
      'SELECT password_hash FROM users WHERE id = $1',
      [req.user.id]
    )

    if (result.rows.length === 0) {
      throw createError('用户不存在', 404)
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, result.rows[0].password_hash)
    if (!isPasswordValid) {
      throw createError('当前密码不正确', 400)
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10)
    await query(
      `UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [newPasswordHash, req.user.id]
    )

    res.json({
      success: true,
      message: '密码修改成功'
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
    }
    return res.status(500).json({
      success: false,
      error: '修改密码失败'
    })
  }
}

router.post('/login', login)
router.post('/register', register)
router.get('/me', authenticate, getProfile)
router.post('/logout', authenticate, logout)
router.put('/profile', authenticate, updateProfile)
router.put('/password', authenticate, updatePassword)

export default router