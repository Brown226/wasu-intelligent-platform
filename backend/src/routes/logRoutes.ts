import express from 'express'
import { Response } from 'express'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { AuthRequest } from '../middleware/authMiddleware.js'
import { getLoginLogs, exportLoginLogs, getConversationLogs } from '../controllers/adminLogController.js'

const router = express.Router()

export const getLogs = async (req: AuthRequest, res: Response) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      user_id, 
      department_id, 
      start_date, 
      end_date,
      sort = 'login_time',
      order = 'desc'
    } = req.query
    
    const offset = (Number(page) - 1) * Number(limit)
    
    let whereClause = 'WHERE 1=1'
    const params: any[] = []
    let paramIndex = 1

    if (user_id) {
      whereClause += ` AND ll.user_id = $${paramIndex++}`
      params.push(user_id)
    }

    if (department_id) {
      whereClause += ` AND u.department_id = $${paramIndex++}`
      params.push(department_id)
    }

    if (start_date) {
      whereClause += ` AND ll.login_time >= $${paramIndex++}`
      params.push(start_date)
    }

    if (end_date) {
      whereClause += ` AND ll.login_time <= $${paramIndex++}`
      params.push(end_date)
    }

    const validSortFields = ['login_time', 'logout_time', 'username', 'department_name']
    const sortField = validSortFields.includes(sort as string) ? sort : 'login_time'
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC'

    const logsResult = await query(
      `SELECT ll.id, ll.user_id, ll.ip_address, ll.login_time, ll.logout_time, ll.user_agent,
              u.username, u.display_name, d.name as department_name, d.code as department_code
       FROM login_logs ll
       LEFT JOIN users u ON ll.user_id = u.id
       LEFT JOIN departments d ON u.department_id = d.id
       ${whereClause}
       ORDER BY ll.${sortField} ${sortOrder}
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, Number(limit), offset]
    )

    const countResult = await query(
      `SELECT COUNT(*) as total
       FROM login_logs ll
       LEFT JOIN users u ON ll.user_id = u.id
       LEFT JOIN departments d ON u.department_id = d.id
       ${whereClause}`,
      params
    )

    const total = parseInt(countResult.rows[0].total)
    const pages = Math.ceil(total / Number(limit))

    res.json({
      success: true,
      data: {
        logs: logsResult.rows,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages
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
      error: '获取日志列表失败'
    })
  }
}

export const getLogById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    const result = await query(
      `SELECT ll.id, ll.user_id, ll.ip_address, ll.login_time, ll.logout_time, ll.user_agent,
              u.username, u.display_name, d.name as department_name, d.code as department_code
       FROM login_logs ll
       LEFT JOIN users u ON ll.user_id = u.id
       LEFT JOIN departments d ON u.department_id = d.id
       WHERE ll.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      throw createError('日志不存在', 404)
    }

    res.json({
      success: true,
      data: result.rows[0]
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
      error: '获取日志详情失败'
    })
  }
}

export const getLoginStats = async (req: AuthRequest, res: Response) => {
  try {
    const { 
      department_id, 
      start_date, 
      end_date,
      group_by = 'day'
    } = req.query
    
    let whereClause = 'WHERE 1=1'
    const params: any[] = []
    let paramIndex = 1

    if (department_id) {
      whereClause += ` AND u.department_id = $${paramIndex++}`
      params.push(department_id)
    }

    if (start_date) {
      whereClause += ` AND ll.login_time >= $${paramIndex++}`
      params.push(start_date)
    }

    if (end_date) {
      whereClause += ` AND ll.login_time <= $${paramIndex++}`
      params.push(end_date)
    }

    let groupByClause = 'DATE(ll.login_time)'
    let selectClause = 'DATE(ll.login_time) as date, COUNT(*) as count'
    
    if (group_by === 'hour') {
      groupByClause = 'DATE_TRUNC(\'hour\', ll.login_time)'
      selectClause = 'DATE_TRUNC(\'hour\', ll.login_time) as hour, COUNT(*) as count'
    } else if (group_by === 'week') {
      groupByClause = 'DATE_TRUNC(\'week\', ll.login_time)'
      selectClause = 'DATE_TRUNC(\'week\', ll.login_time) as week, COUNT(*) as count'
    } else if (group_by === 'month') {
      groupByClause = 'DATE_TRUNC(\'month\', ll.login_time)'
      selectClause = 'DATE_TRUNC(\'month\', ll.login_time) as month, COUNT(*) as count'
    }

    const statsResult = await query(
      `SELECT ${selectClause}
       FROM login_logs ll
       LEFT JOIN users u ON ll.user_id = u.id
       ${whereClause}
       GROUP BY ${groupByClause}
       ORDER BY ${groupByClause}`,
      params
    )

    const departmentStatsResult = await query(
      `SELECT d.name as department_name, d.code as department_code, COUNT(*) as count
       FROM login_logs ll
       LEFT JOIN users u ON ll.user_id = u.id
       LEFT JOIN departments d ON u.department_id = d.id
       ${whereClause}
       GROUP BY d.id, d.name, d.code
       ORDER BY count DESC`,
      params
    )

    res.json({
      success: true,
      data: {
        timeStats: statsResult.rows,
        departmentStats: departmentStatsResult.rows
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
      error: '获取登录统计失败'
    })
  }
}

router.get('/', getLogs)
router.get('/login', getLoginLogs)
router.get('/login/export', exportLoginLogs)
router.get('/stats/login', getLoginStats)
router.get('/conversation', getConversationLogs)
// 动态路由放在最后
router.get('/:id', getLogById)

export default router