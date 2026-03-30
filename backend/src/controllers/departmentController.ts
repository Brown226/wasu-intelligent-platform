import { Response } from 'express'
import { query } from '../utils/db.js'
import { AuthRequest } from '../middleware/authMiddleware.js'

/**
 * 获取部门列表
 * @param req 请求对象
 * @param res 响应对象
 */
export const getDepartments = async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(
      `SELECT id, code, name, category, display_order
       FROM departments
       ORDER BY display_order ASC`
    )

    res.json({
      success: true,
      data: result.rows
    })
  } catch (error) {
    console.error('获取部门列表失败:', error)
    res.status(500).json({
      success: false,
      error: '获取部门列表失败'
    })
  }
}
