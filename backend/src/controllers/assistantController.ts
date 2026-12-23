import { Response } from 'express'
import { query } from '../utils/db'
import { createError } from '../middleware/errorHandler'
import { AuthRequest } from '../middleware/authMiddleware'

export const getAccessibleAssistants = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      throw createError('未认证', 401)
    }

    const departmentId = req.user.department_id

    // 检查是否为领导部门（①和④）
    const deptResult = await query(
      `SELECT code FROM departments WHERE id = $1`,
      [departmentId]
    )

    if (deptResult.rows.length === 0) {
      throw createError('部门不存在', 404)
    }

    const deptCode = deptResult.rows[0].code
    let assistantsResult

    if (deptCode === '①' || deptCode === '④') {
      // 领导部门可访问所有助手
      assistantsResult = await query(
        `SELECT id, name, description, display_order
         FROM primary_assistants
         WHERE is_active = TRUE
         ORDER BY display_order, name`
      )
    } else {
      // 查询有权限的助手
      // 注意：这里只查询存在于department_permissions表中的助手
      assistantsResult = await query(
        `SELECT DISTINCT pa.id, pa.name, pa.description, pa.display_order
         FROM primary_assistants pa
         INNER JOIN department_permissions dp ON pa.id = dp.primary_assistant_id
         WHERE dp.department_id = $1 AND pa.is_active = TRUE
         ORDER BY pa.display_order, name`,
        [departmentId]
      )
    }

    res.json({
      success: true,
      data: assistantsResult.rows,
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
      })
    }
    res.status(500).json({
      success: false,
      error: '获取助手列表失败',
    })
  }
}

export const getPrimaryAssistants = async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(
      `SELECT id, name, description, display_order, created_at, updated_at, is_active
       FROM primary_assistants
       ORDER BY display_order, name`
    )

    res.json({
      success: true,
      data: result.rows,
    })
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: '获取一级助手列表失败',
    })
  }
}

export const getPrimaryAssistantById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    const result = await query(
      `SELECT id, name, description, display_order, created_at, updated_at, is_active
       FROM primary_assistants
       WHERE id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      throw createError('一级助手不存在', 404)
    }

    res.json({
      success: true,
      data: result.rows[0],
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
      })
    }
    res.status(500).json({
      success: false,
      error: '获取一级助手信息失败',
    })
  }
}

export const getSecondaryAssistants = async (req: AuthRequest, res: Response) => {
  try {
    const { primary_id } = req.query

    let queryText = `
      SELECT sa.id, sa.primary_assistant_id, sa.name, sa.url, sa.display_order,
             sa.created_at, sa.updated_at, sa.is_active, sa.mode,
             pa.name as primary_assistant_name
      FROM secondary_assistants sa
      LEFT JOIN primary_assistants pa ON sa.primary_assistant_id = pa.id
      WHERE sa.is_active = TRUE
    `
    const params: any[] = []

    if (primary_id) {
      queryText += ` AND sa.primary_assistant_id = $1`
      params.push(primary_id)
    }

    queryText += ` ORDER BY sa.display_order, sa.name`

    const result = await query(queryText, params)

    res.json({
      success: true,
      data: result.rows,
    })
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: '获取二级助手列表失败',
    })
  }
}

export const getSecondaryAssistantById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    const result = await query(
      `SELECT sa.id, sa.primary_assistant_id, sa.name, sa.url, sa.display_order,
              sa.created_at, sa.updated_at, sa.is_active, sa.mode,
              pa.name as primary_assistant_name
       FROM secondary_assistants sa
       LEFT JOIN primary_assistants pa ON sa.primary_assistant_id = pa.id
       WHERE sa.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      throw createError('二级助手不存在', 404)
    }

    res.json({
      success: true,
      data: result.rows[0],
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
      })
    }
    res.status(500).json({
      success: false,
      error: '获取二级助手信息失败',
    })
  }
}

export const createPrimaryAssistant = async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, display_order } = req.body

    if (!name) {
      throw createError('助手名称不能为空', 400)
    }

    const result = await query(
      `INSERT INTO primary_assistants (name, description, display_order, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, TRUE, NOW(), NOW())
       RETURNING id, name, description, display_order, created_at, updated_at, is_active`,
      [name, description || null, display_order || 0]
    )

    res.status(201).json({
      success: true,
      data: result.rows[0],
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
      })
    }
    res.status(500).json({
      success: false,
      error: '创建一级助手失败',
    })
  }
}

export const updatePrimaryAssistant = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { name, description, display_order, is_active } = req.body

    const checkResult = await query(
      `SELECT id FROM primary_assistants WHERE id = $1`,
      [id]
    )

    if (checkResult.rows.length === 0) {
      throw createError('一级助手不存在', 404)
    }

    const updates: string[] = []
    const params: any[] = []
    let paramIndex = 1

    if (name !== undefined) {
      updates.push(`name = $${paramIndex++}`)
      params.push(name)
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex++}`)
      params.push(description)
    }
    if (display_order !== undefined) {
      updates.push(`display_order = $${paramIndex++}`)
      params.push(display_order)
    }
    if (is_active !== undefined) {
      updates.push(`is_active = $${paramIndex++}`)
      params.push(is_active)
    }

    if (updates.length === 0) {
      throw createError('没有提供要更新的字段', 400)
    }

    updates.push(`updated_at = NOW()`)
    params.push(id)

    const result = await query(
      `UPDATE primary_assistants SET ${updates.join(', ')} WHERE id = $${paramIndex}
       RETURNING id, name, description, display_order, created_at, updated_at, is_active`,
      params
    )

    res.json({
      success: true,
      data: result.rows[0],
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
      })
    }
    res.status(500).json({
      success: false,
      error: '更新一级助手失败',
    })
  }
}

export const deletePrimaryAssistant = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    const checkResult = await query(
      `SELECT id FROM primary_assistants WHERE id = $1`,
      [id]
    )

    if (checkResult.rows.length === 0) {
      throw createError('一级助手不存在', 404)
    }

    await query(`DELETE FROM secondary_assistants WHERE primary_assistant_id = $1`, [id])
    await query(`DELETE FROM department_permissions WHERE primary_assistant_id = $1`, [id])
    await query(`DELETE FROM primary_assistants WHERE id = $1`, [id])

    res.json({
      success: true,
      message: '删除成功',
    })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
      })
    }
    res.status(500).json({
      success: false,
      error: '删除一级助手失败',
    })
  }
}

