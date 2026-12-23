import { Request, Response, NextFunction } from 'express'
import { verifyToken } from '../utils/jwt.js'
import { query } from '../utils/db.js'
import { createError } from './errorHandler.js'

export interface AuthRequest extends Request {
  user?: {
    id: string
    username: string
    department_id: number
    role?: string
  }
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw createError('未提供认证令牌', 401)
    }

    const token = authHeader.substring(7)
    const decoded = verifyToken(token)

    // 从数据库获取最新用户信息
    const result = await query(
      `SELECT u.id, u.username, u.department_id, u.is_active,
              COALESCE(ur.role, 'user') as role
       FROM users u
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       WHERE u.id = $1`,
      [decoded.userId]
    )

    if (result.rows.length === 0) {
      throw createError('用户不存在', 401)
    }

    const user = result.rows[0]
    if (!user.is_active) {
      throw createError('用户已被禁用', 403)
    }

    req.user = {
      id: user.id,
      username: user.username,
      department_id: user.department_id,
      role: user.role,
    }

    next()
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
      })
    }
    return res.status(401).json({
      success: false,
      error: '认证失败',
    })
  }
}

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: '需要管理员权限',
    })
  }
  next()
}

