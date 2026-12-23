import { Response } from 'express'
import { query } from '../utils/db'
import { createError } from '../middleware/errorHandler'
import { AuthRequest } from '../middleware/authMiddleware'

export const getLoginLogs = async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 50, start_date, end_date, user_id } = req.query

    const offset = (Number(page) - 1) * Number(limit)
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

    params.push(limit, offset)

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
        page: Number(page),
        limit: Number(limit),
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
    res.send('\ufeff' + csv)
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: '导出登录日志失败',
    })
  }
}

export const getConversationLogs = async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 50, user_id, start_date, end_date, keywords } = req.query

    const offset = (Number(page) - 1) * Number(limit)
    const conditions: string[] = []
    const params: any[] = []
    let paramIndex = 1

    if (user_id) {
      conditions.push(`cl.user_id = $${paramIndex++}`)
      params.push(user_id)
    }

    if (start_date) {
      conditions.push(`cl.created_at >= $${paramIndex++}`)
      params.push(start_date)
    }

    if (end_date) {
      conditions.push(`cl.created_at <= $${paramIndex++}`)
      params.push(end_date)
    }

    if (keywords) {
      conditions.push(`(cl.user_query ILIKE $${paramIndex} OR cl.assistant_response ILIKE $${paramIndex})`)
      params.push(`%${keywords}%`)
    }

    const whereClause = conditions.length > 0
      ? `WHERE ${conditions.join(' AND ')}`
      : ''

    const result = await query(
      `SELECT cl.id, cl.user_id, cl.conversation_id, cl.user_query, cl.assistant_response,
              cl.created_at, cl.duration_ms, cl.token_usage, cl.is_successful,
              u.username, u.display_name
       FROM conversation_logs cl
       LEFT JOIN users u ON cl.user_id = u.id
       ${whereClause}
       ORDER BY cl.created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, limit, offset]
    )

    const countResult = await query(
      `SELECT COUNT(*) as total
       FROM conversation_logs cl
       ${whereClause}`,
      params
    )

    res.json({
      success: true,
      data: {
        logs: result.rows,
        total: parseInt(countResult.rows[0].total),
        page: Number(page),
        limit: Number(limit),
      },
    })
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: '获取对话日志失败',
    })
  }
}


