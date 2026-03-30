import { Response } from 'express'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { AuthRequest } from '../middleware/authMiddleware.js'

export const getLoginLogs = async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 50, start_date, end_date, user_id } = req.query

    // 确保所有分页参数都是数字类型
    const pageNum = Number(page)
    const limitNum = Number(limit)
    const offset = (pageNum - 1) * limitNum
    const conditions: string[] = []
    const params: any[] = []
    let paramIndex = 1

    if (start_date) {
      conditions.push(`login_time >= $${paramIndex++}`)
      params.push(start_date)
    }

    if (end_date) {
      conditions.push(`login_time <= $${paramIndex++}`)
      params.push(end_date)
    }

    if (user_id) {
      conditions.push(`ll.user_id = $${paramIndex++}`)
      params.push(user_id)
    }

    const whereClause = conditions.length > 0
      ? `WHERE ${conditions.join(' AND ')}`
      : ''

    const queryText = `
      SELECT ll.id, ll.user_id, ll.ip_address, ll.login_time, ll.logout_time,
             u.username, u.display_name,
             CASE 
               WHEN ll.ip_address LIKE '::ffff:%' THEN SUBSTRING(ll.ip_address FROM 8)
               ELSE ll.ip_address 
             END as clean_ip
      FROM login_logs ll
      LEFT JOIN users u ON ll.user_id = u.id
      ${whereClause}
      ORDER BY ll.login_time DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `

    // 注意参数顺序：先limit，再offset，与SQL中的索引匹配
    params.push(limitNum, offset)

    const result = await query(queryText, params)
    
    // Process IP addresses in the result
    const logs = result.rows.map((row: any) => {
      let ip = row.ip_address || ''
      if (ip.startsWith('::ffff:')) {
        ip = ip.substring(7)
      }
      return {
        ...row,
        ip_address: ip
      }
    })

    const countQuery = `
      SELECT COUNT(*) as total
      FROM login_logs ll
      ${whereClause}
    `
    const countParams = params.slice(0, -2) // 移除limit和offset
    const countResult = await query(countQuery, countParams)

    res.json({
      success: true,
      data: {
        logs: logs,
        total: parseInt(countResult.rows[0].total),
        page: pageNum,
        limit: limitNum,
      },
    })
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: '获取登录日志失败',
    })
  }
}

export const exportLoginLogs = async (req: AuthRequest, res: Response) => {
  try {
    const { start_date, end_date } = req.query

    const conditions: string[] = []
    const params: any[] = []
    let paramIndex = 1

    if (start_date) {
      conditions.push(`login_time >= $${paramIndex++}`)
      params.push(start_date)
    }

    if (end_date) {
      conditions.push(`login_time <= $${paramIndex++}`)
      params.push(end_date)
    }

    const whereClause = conditions.length > 0
      ? `WHERE ${conditions.join(' AND ')}`
      : ''

    const result = await query(
      `SELECT ll.id, ll.user_id, u.username, u.display_name, ll.ip_address, ll.login_time
       FROM login_logs ll
       LEFT JOIN users u ON ll.user_id = u.id
       ${whereClause}
       ORDER BY ll.login_time DESC`,
      params
    )

    // 生成CSV内容
    const csvHeader = '登录ID,用户ID,账号,用户名,IP地址,登录时间\n'
    const csvRows = result.rows.map((row: any) => {
      return `${row.id},${row.user_id},${row.username || ''},${row.display_name || ''},${row.ip_address},${row.login_time}`
    }).join('\n')

    const csv = csvHeader + csvRows

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename=login_logs_${Date.now()}.csv`)
    res.send('\ufeff' + csv) // 添加BOM以支持Excel正确显示中文
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: '导出登录日志失败',
    })
  }
}

// 对话日志查询
export const getConversationLogs = async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 10, start_date, end_date, username, platform, secondary_assistant_id, department_ids, sort_by = 'created_at', sort_order = 'DESC' } = req.query

    // 确保所有分页参数都是数字类型
    const pageNum = Number(page)
    const limitNum = Number(limit)
    const offset = (pageNum - 1) * limitNum

    const conditions: string[] = []
    const params: any[] = []
    let paramIndex = 1

    if (start_date) {
      conditions.push(`cl.created_at >= $${paramIndex++}`)
      params.push(start_date)
    }

    if (end_date) {
      conditions.push(`cl.created_at <= $${paramIndex++}`)
      params.push(end_date)
    }

    if (username) {
      conditions.push(`u.username ILIKE $${paramIndex++}`)
      params.push(`%${username}%`)
    }

    if (platform) {
      conditions.push(`sa.platform = $${paramIndex++}`)
      params.push(platform)
    }

    if (secondary_assistant_id) {
      conditions.push(`cl.secondary_assistant_id = $${paramIndex++}`)
      params.push(secondary_assistant_id)
    }

    if (department_ids) {
      let deptIds: number[] = []
      if (Array.isArray(department_ids)) {
        deptIds = department_ids.map(Number)
      } else if (typeof department_ids === 'string') {
        deptIds = department_ids.split(',').map(Number)
      }
      if (deptIds.length > 0) {
        conditions.push(`d.id = ANY($${paramIndex++})`)
        params.push(deptIds)
      }
    }

    const whereClause = conditions.length > 0
      ? `WHERE ${conditions.join(' AND ')}`
      : ''

    // 验证排序字段
    const validSortFields = ['department_name', 'secondary_assistant_name', 'created_at']
    const sortField = validSortFields.includes(sort_by as string) ? sort_by : 'created_at'
    const order = (sort_order as string).toUpperCase() === 'ASC' ? 'ASC' : 'DESC'

    // 构建排序语句
    let orderByClause = ''
    if (sortField === 'department_name') {
      orderByClause = `ORDER BY d.name ${order}`
    } else if (sortField === 'secondary_assistant_name') {
      orderByClause = `ORDER BY sa.name ${order}`
    } else {
      orderByClause = `ORDER BY cl.${sortField} ${order}`
    }

    // 查询对话日志
    const limitParamIndex = paramIndex
    const offsetParamIndex = paramIndex + 1
    
    const queryText = `
      SELECT cl.id, cl.user_id, u.username, u.display_name, 
             d.id as department_id, d.name as department_name, d.code as department_code,
             cl.secondary_assistant_id, sa.name as secondary_assistant_name, 
             sa.platform, 
             cl.message_content, cl.response_content, cl.created_at
      FROM conversation_logs cl
      LEFT JOIN users u ON cl.user_id = u.id
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN secondary_assistants sa ON cl.secondary_assistant_id = sa.id
      ${whereClause}
      ${orderByClause}
      LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}
    `

    // 添加分页参数
    params.push(limitNum, offset)

    const result = await query(queryText, params)

    // 查询总数
    const countQuery = `
      SELECT COUNT(*) as total
      FROM conversation_logs cl
      LEFT JOIN users u ON cl.user_id = u.id
      LEFT JOIN departments d ON u.department_id = d.id
      LEFT JOIN secondary_assistants sa ON cl.secondary_assistant_id = sa.id
      ${whereClause}
    `
    const countParams = params.slice(0, -2) // 移除limit和offset
    const countResult = await query(countQuery, countParams)

    // 计算总页数
    const total = parseInt(countResult.rows[0].total)
    const pages = Math.ceil(total / limitNum)

    res.json({
      success: true,
      data: {
        logs: result.rows,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: total,
          pages: pages
        }
      }
    })
  } catch (error: any) {
    console.error('获取对话日志失败:', error)
    res.status(500).json({
      success: false,
      error: '获取对话日志失败',
    })
  }
}

