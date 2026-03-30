import { Response, NextFunction } from 'express'
import { query } from '../utils/db.js'
import { AuthRequest } from './authMiddleware.js'
import { createError } from './errorHandler.js'

export const checkAssistantPermission = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      throw createError('未认证', 401)
    }

    const assistantId = req.params.id || req.body.primary_assistant_id
    if (!assistantId) {
      return next()
    }

    const departmentId = req.user.department_id

    const deptResult = await query(
      `SELECT id FROM departments WHERE id = $1`,
      [departmentId]
    )

    if (deptResult.rows.length === 0) {
      throw createError('部门不存在', 404)
    }

    const permResult = await query(
      `SELECT COUNT(*) as count
       FROM department_permissions
       WHERE department_id = $1 AND primary_assistant_id = $2`,
      [departmentId, assistantId]
    )

    if (parseInt(permResult.rows[0].count) === 0) {
      throw createError('无权访问此助手', 403)
    }

    next()
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
      })
    }
    return res.status(500).json({
      success: false,
      error: '权限检查失败',
    })
  }
}

