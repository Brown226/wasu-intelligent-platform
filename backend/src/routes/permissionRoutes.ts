import express from 'express'
import { Response } from 'express'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { AuthRequest, authenticate } from '../middleware/authMiddleware.js'
import { getPermissions, updatePermissions, resetDefaultPermissions } from '../controllers/permissionController.js'

const router = express.Router()

// 应用认证中间件到所有权限路由
router.use(authenticate)

// 获取权限配置（矩阵形式）
router.get('/', getPermissions)

// 批量更新权限配置
router.post('/batch', updatePermissions)

// 重置为默认权限
router.post('/reset-default', resetDefaultPermissions)

export const getUserPermissions = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      throw createError('未认证', 401)
    }

    const departmentId = req.user.department_id

    const result = await query(
      `SELECT DISTINCT pa.id, pa.name, pa.description, pa.display_order
       FROM primary_assistants pa
       INNER JOIN department_permissions dp ON pa.id = dp.primary_assistant_id
       WHERE pa.is_active = TRUE
         AND dp.department_id = $1
       ORDER BY pa.display_order, pa.name`,
      [departmentId]
    )

    res.json({
      success: true,
      data: result.rows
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
      error: '获取用户权限失败'
    })
  }
}

// 获取用户权限
router.get('/user', getUserPermissions)

export default router