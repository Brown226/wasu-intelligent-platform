import { Response } from 'express'
import { z } from 'zod'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { AuthRequest } from '../middleware/authMiddleware.js'
import { cacheAssistantData, getOrSetCache } from '../services/cacheService.js'

// 参数验证模式
const idSchema = z.object({
  id: z.string().or(z.number()).transform((val: any) => String(val))
})

const secondaryAssistantsQuerySchema = z.object({
  primary_id: z.string().optional().transform((val: any) => {
    if (val === undefined || val === null || val === '') return undefined;
    return val;
  })
})

export const getAccessibleAssistants = async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw createError('未认证', 401)
  }

  const departmentId = req.user.department_id

  // 使用缓存获取数据
  const assistantsResult = await getOrSetCache(
    `assistants:accessible:${departmentId}`,
    async () => {
      const result = await query(
        `SELECT DISTINCT pa.id, pa.name, pa.description, pa.display_order
         FROM primary_assistants pa
         INNER JOIN department_permissions dp ON pa.id = dp.primary_assistant_id
         WHERE pa.is_active = TRUE
           AND dp.department_id = $1
         ORDER BY pa.display_order, pa.name`,
        [departmentId]
      )

      if (result.rows.length === 0) {
        const deptResult = await query(
          `SELECT id FROM departments WHERE id = $1`,
          [departmentId]
        )
        if (deptResult.rows.length === 0) {
          throw createError('部门不存在', 404)
        }
      }

      return result
    },
    300 // 5 分钟缓存
  )

  res.json({
    success: true,
    data: assistantsResult.rows,
  })
}

export const getPrimaryAssistants = async (req: AuthRequest, res: Response) => {
  // 使用缓存获取数据
  const result = await getOrSetCache(
    'assistants:primary:all',
    async () => {
      return await query(
        `SELECT id, name, description, display_order, created_at, updated_at, is_active
         FROM primary_assistants
         ORDER BY display_order, name`
      )
    },
    300 // 5 分钟缓存
  )

  res.json({
    success: true,
    data: result.rows,
  })
}

export const getPrimaryAssistantById = async (req: AuthRequest, res: Response) => {
  // 验证路径参数
  const validation = idSchema.safeParse(req.params)
  if (!validation.success) {
    throw createError(validation.error.issues[0].message, 400)
  }

  const { id } = validation.data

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
}

export const getSecondaryAssistants = async (req: AuthRequest, res: Response) => {
  // 验证查询参数
  const validation = secondaryAssistantsQuerySchema.safeParse(req.query)
  if (!validation.success) {
    throw createError(validation.error.issues[0].message, 400)
  }

  const { primary_id } = validation.data

  let queryText = `
    SELECT sa.id, sa.primary_assistant_id, sa.name, sa.description, sa.url, sa.display_order,
           sa.created_at, sa.updated_at, sa.is_active, sa.mode,
           sa.platform, sa.api_url, sa.user_identifier, sa.conversation_id,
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
}

export const getSecondaryAssistantById = async (req: AuthRequest, res: Response) => {
  // 验证路径参数
  const validation = idSchema.safeParse(req.params)
  if (!validation.success) {
    throw createError(validation.error.issues[0].message, 400)
  }

  const { id } = validation.data

  const result = await query(
    `SELECT sa.id, sa.primary_assistant_id, sa.name, sa.description, sa.url, sa.display_order,
            sa.created_at, sa.updated_at, sa.is_active, sa.mode,
            sa.platform, sa.api_url, sa.api_key, sa.user_identifier, sa.conversation_id,
            pa.name as primary_assistant_name
     FROM secondary_assistants sa
     LEFT JOIN primary_assistants pa ON sa.primary_assistant_id = pa.id
     WHERE sa.id = $1`,
    [id]
  )

  if (result.rows.length === 0) {
    throw createError('二级助手不存在', 404)
  }

  const row = result.rows[0]
  const { decrypt } = await import('../utils/crypto.js')
  const { config } = await import('../config/config.js')

  let api_key = ''
  if (row.api_key) {
    try {
      api_key = decrypt(row.api_key, config.apiKeySecret)
    } catch (error) {
      api_key = ''
    }
  }

  res.json({
    success: true,
    data: {
      ...row,
      api_key
    },
  })
}

// 创建一级助手
export const createPrimaryAssistant = async (req: AuthRequest, res: Response) => {
  // 验证请求体
  const createSchema = z.object({
    name: z.string().min(1, '名称不能为空'),
    description: z.string().optional(),
    display_order: z.number().optional().default(0)
  })

  const validation = createSchema.safeParse(req.body)
  if (!validation.success) {
    throw createError(validation.error.issues[0].message, 400)
  }

  const { name, description, display_order } = validation.data

  try {
    const result = await query(
      `INSERT INTO primary_assistants (name, description, display_order)
       VALUES ($1, $2, $3)
       RETURNING id, name, description, display_order, created_at, updated_at, is_active`,
      [name, description, display_order]
    )

    res.json({
      success: true,
      data: result.rows[0],
      message: '一级助手创建成功'
    })
  } catch (error: any) {
    if (error.code === '23505') {
      throw createError('一级助手名称已存在', 409)
    }
    throw createError('创建一级助手失败', 500)
  }
}

// 更新一级助手
export const updatePrimaryAssistant = async (req: AuthRequest, res: Response) => {
  // 验证路径参数
  const idValidation = idSchema.safeParse(req.params)
  if (!idValidation.success) {
    throw createError(idValidation.error.issues[0].message, 400)
  }

  // 验证请求体
  const updateSchema = z.object({
    name: z.string().min(1, '名称不能为空').optional(),
    description: z.string().optional(),
    display_order: z.number().optional(),
    is_active: z.boolean().optional()
  })

  const bodyValidation = updateSchema.safeParse(req.body)
  if (!bodyValidation.success) {
    throw createError(bodyValidation.error.issues[0].message, 400)
  }

  const { id } = idValidation.data
  const updateData = bodyValidation.data

  // 构建更新查询
  const updateFields = Object.keys(updateData).filter(key => updateData[key as keyof typeof updateData] !== undefined)
  if (updateFields.length === 0) {
    throw createError('没有需要更新的字段', 400)
  }

  const setClause = updateFields.map((field, index) => `${field} = $${index + 2}`).join(', ')
  const values = [...updateFields.map(field => updateData[field as keyof typeof updateData]), id]

  try {
    const result = await query(
      `UPDATE primary_assistants
       SET ${setClause}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${updateFields.length + 2}
       RETURNING id, name, description, display_order, created_at, updated_at, is_active`,
      values
    )

    if (result.rows.length === 0) {
      throw createError('一级助手不存在', 404)
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: '一级助手更新成功'
    })
  } catch (error: any) {
    if (error.code === '23505') {
      throw createError('一级助手名称已存在', 409)
    }
    throw createError('更新一级助手失败', 500)
  }
}

// 删除一级助手
export const deletePrimaryAssistant = async (req: AuthRequest, res: Response) => {
  // 验证路径参数
  const validation = idSchema.safeParse(req.params)
  if (!validation.success) {
    throw createError(validation.error.issues[0].message, 400)
  }

  const { id } = validation.data

  try {
    // 检查一级助手是否存在
    const checkResult = await query(
      `SELECT id FROM primary_assistants WHERE id = $1`,
      [id]
    )

    if (checkResult.rows.length === 0) {
      throw createError('一级助手不存在', 404)
    }

    // 删除一级助手（关联的二级助手会通过外键约束自动删除）
    await query(
      `DELETE FROM primary_assistants WHERE id = $1`,
      [id]
    )

    res.json({
      success: true,
      message: '一级助手删除成功'
    })
  } catch (error: any) {
    throw createError('删除一级助手失败', 500)
  }
}

