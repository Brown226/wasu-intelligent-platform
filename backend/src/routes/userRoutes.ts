import express from 'express'
import { Response } from 'express'
import bcrypt from 'bcryptjs'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { AuthRequest } from '../middleware/authMiddleware.js'
import { resetPassword } from '../utils/password.js'

const router = express.Router()

export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10, department, search } = req.query
    const offset = (Number(page) - 1) * Number(limit)

    let whereClause = ''
    const params: any[] = []
    let paramIndex = 1

    if (department || search) {
      whereClause = 'WHERE'
      
      if (department) {
        whereClause += ` u.department_id = $${paramIndex++}`
        params.push(department)
      }

      if (search) {
        if (department) {
          whereClause += ' AND'
        }
        whereClause += ` (u.username ILIKE $${paramIndex++} OR u.display_name ILIKE $${paramIndex++})`
        params.push(`%${search}%`, `%${search}%`)
      }
    }

    const usersResult = await query(
      `SELECT u.id, u.username, u.display_name, u.department_id, u.created_at, u.updated_at, u.is_active,
              d.name as department_name,
              COALESCE(ur.role, 'user') as role
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, Number(limit), offset]
    )

    const countResult = await query(
      `SELECT COUNT(*) as total
       FROM users u
       ${whereClause}`,
      params
    )

    const total = parseInt(countResult.rows[0].total)
    const pages = Math.ceil(total / Number(limit))

    res.json({
      success: true,
      data: {
        users: usersResult.rows,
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
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
      return
    }
    res.status(500).json({
      success: false,
      error: '获取用户列表失败'
    })
  }
}

export const getUserById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const result = await query(
      `SELECT u.id, u.username, u.display_name, u.department_id, u.created_at, u.updated_at, u.is_active,
              d.name as department_name,
              COALESCE(ur.role, 'user') as role
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       WHERE u.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      throw createError('用户不存在', 404)
    }

    res.json({
      success: true,
      data: result.rows[0]
    })
  } catch (error: any) {
    if (error.statusCode) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
      return
    }
    res.status(500).json({
      success: false,
      error: '获取用户信息失败'
    })
  }
}

export const createUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { username, password, department_id, display_name, role = 'user' } = req.body

    if (!username || !password || !department_id) {
      throw createError('用户名、密码和部门是必填的', 400)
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
      [department_id]
    )

    if (departmentExists.rows.length === 0) {
      throw createError('部门不存在', 400)
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const newUser = await query(
      `INSERT INTO users (username, password_hash, department_id, display_name) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, username, department_id, display_name, created_at`,
      [username, passwordHash, department_id, display_name || username]
    )

    const user = newUser.rows[0]

    await query(
      'INSERT INTO user_roles (user_id, role) VALUES ($1, $2)',
      [user.id, role]
    )

    const departmentResult = await query(
      'SELECT name FROM departments WHERE id = $1',
      [department_id]
    )

    res.status(201).json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        department_id: user.department_id,
        department_name: departmentResult.rows[0]?.name,
        role,
        created_at: user.created_at
      }
    })
  } catch (error: any) {
    if (error.statusCode) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
      return
    }
    res.status(500).json({
      success: false,
      error: '创建用户失败'
    })
  }
}

export const updateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { username, display_name, department_id, role, is_active } = req.body

    // 检查用户是否为管理员
    const currentUserRole = await query(
      'SELECT role FROM user_roles WHERE user_id = $1',
      [id]
    )

    const isAdmin = currentUserRole.rows.length > 0 && currentUserRole.rows[0].role === 'admin'

    // 管理员用户不能修改角色和状态
    if (isAdmin) {
      if (role !== undefined || is_active !== undefined) {
        throw createError('管理员账号的角色和状态不可修改', 403)
      }
    }

    const userExists = await query(
      'SELECT id FROM users WHERE id = $1',
      [id]
    )

    if (userExists.rows.length === 0) {
      throw createError('用户不存在', 404)
    }

    if (username) {
      const existingUser = await query(
        'SELECT id FROM users WHERE username = $1 AND id != $2',
        [username, id]
      )

      if (existingUser.rows.length > 0) {
        throw createError('用户名已存在', 400)
      }
    }

    if (department_id) {
      const departmentExists = await query(
        'SELECT id FROM departments WHERE id = $1',
        [department_id]
      )

      if (departmentExists.rows.length === 0) {
        throw createError('部门不存在', 400)
      }
    }

    const updateFields = []
    const params: any[] = []
    let paramIndex = 1

    if (username !== undefined) {
      updateFields.push(`username = $${paramIndex++}`)
      params.push(username)
    }

    if (display_name !== undefined) {
      updateFields.push(`display_name = $${paramIndex++}`)
      params.push(display_name)
    }

    if (department_id !== undefined) {
      updateFields.push(`department_id = $${paramIndex++}`)
      params.push(department_id)
    }

    // 只有非管理员才能修改状态
    if (is_active !== undefined && !isAdmin) {
      updateFields.push(`is_active = $${paramIndex++}`)
      params.push(is_active)
    }

    if (updateFields.length > 0) {
      updateFields.push(`updated_at = CURRENT_TIMESTAMP`)
      params.push(id)

      await query(
        `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${paramIndex}`,
        params
      )
    }

    // 只有非管理员才能修改角色
    if (role !== undefined && !isAdmin) {
      await query(
        `INSERT INTO user_roles (user_id, role) 
         VALUES ($1, $2) 
         ON CONFLICT (user_id, role) 
         DO UPDATE SET role = EXCLUDED.role`,
        [id, role]
      )
    }

    const updatedUser = await query(
      `SELECT u.id, u.username, u.display_name, u.department_id, u.created_at, u.updated_at, u.is_active,
              d.name as department_name,
              COALESCE(ur.role, 'user') as role
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN user_roles ur ON u.id = ur.user_id
       WHERE u.id = $1`,
      [id]
    )

    res.json({
      success: true,
      data: updatedUser.rows[0]
    })
  } catch (error: any) {
    if (error.statusCode) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
      return
    }
    res.status(500).json({
      success: false,
      error: '更新用户失败'
    })
  }
}

export const deleteUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const userExists = await query(
      'SELECT id FROM users WHERE id = $1',
      [id]
    )

    if (userExists.rows.length === 0) {
      throw createError('用户不存在', 404)
    }

    await query('BEGIN')

    try {
      await query('DELETE FROM password_reset_logs WHERE target_user_id = $1', [id])
      await query('DELETE FROM conversation_logs WHERE user_id = $1', [id])
      await query('DELETE FROM login_logs WHERE user_id = $1', [id])
      await query('DELETE FROM users WHERE id = $1', [id])
      await query('COMMIT')
    } catch (error) {
      await query('ROLLBACK')
      throw error
    }

    res.json({
      success: true,
      message: '用户已删除'
    })
  } catch (error: any) {
    if (error.statusCode) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
      return
    }
    res.status(500).json({
      success: false,
      error: '删除用户失败'
    })
  }
}

export const updateUserStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { is_active } = req.body

    if (typeof is_active !== 'boolean') {
      throw createError('is_active必须是布尔值', 400)
    }

    // 检查用户是否为管理员
    const userRole = await query(
      'SELECT role FROM user_roles WHERE user_id = $1',
      [id]
    )

    if (userRole.rows.length > 0 && userRole.rows[0].role === 'admin') {
      throw createError('管理员账号状态不可修改', 403)
    }

    const userExists = await query(
      'SELECT id FROM users WHERE id = $1',
      [id]
    )

    if (userExists.rows.length === 0) {
      throw createError('用户不存在', 404)
    }

    await query('UPDATE users SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [is_active, id])

    res.json({
      success: true,
      message: is_active ? '用户已启用' : '用户已禁用'
    })
  } catch (error: any) {
    if (error.statusCode) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
      return
    }
    res.status(500).json({
      success: false,
      error: '更新用户状态失败'
    })
  }
}

export const resetUserPassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    // 检查用户是否为管理员
    const userRole = await query(
      'SELECT role FROM user_roles WHERE user_id = $1',
      [id]
    )

    if (userRole.rows.length > 0 && userRole.rows[0].role === 'admin') {
      throw createError('管理员账号密码不可重置', 403)
    }

    const userExists = await query(
      'SELECT id FROM users WHERE id = $1',
      [id]
    )

    if (userExists.rows.length === 0) {
      throw createError('用户不存在', 404)
    }

    await resetPassword(id)

    res.json({
      success: true,
      message: '密码重置成功'
    })
  } catch (error: any) {
    if (error.statusCode) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
      return
    }
    res.status(500).json({
      success: false,
      error: '密码重置失败'
    })
  }
}

export const batchResetPassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { user_ids } = req.body

    if (!Array.isArray(user_ids) || user_ids.length === 0) {
      throw createError('user_ids必须是一个非空数组', 400)
    }

    // 检查是否包含管理员用户
    const adminUsers = await query(
      'SELECT user_id FROM user_roles WHERE user_id = ANY($1::uuid[]) AND role = $2',
      [user_ids, 'admin']
    )

    if (adminUsers.rows.length > 0) {
      throw createError('管理员账号密码不可重置', 403)
    }

    for (const user_id of user_ids) {
      await resetPassword(user_id)
    }

    res.json({
      success: true,
      message: '批量密码重置成功'
    })
  } catch (error: any) {
    if (error.statusCode) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
      return
    }
    res.status(500).json({
      success: false,
      error: '批量密码重置失败'
    })
  }
}

export const batchUpdateStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { user_ids, is_active } = req.body

    if (!Array.isArray(user_ids) || user_ids.length === 0) {
      throw createError('user_ids必须是一个非空数组', 400)
    }

    if (typeof is_active !== 'boolean') {
      throw createError('is_active必须是布尔值', 400)
    }

    // 检查是否包含管理员用户
    const adminUsers = await query(
      'SELECT user_id FROM user_roles WHERE user_id = ANY($1::uuid[]) AND role = $2',
      [user_ids, 'admin']
    )

    if (adminUsers.rows.length > 0) {
      throw createError('管理员账号状态不可修改', 403)
    }

    await query(
      'UPDATE users SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE id = ANY($2::uuid[])',
      [is_active, user_ids]
    )

    res.json({
      success: true,
      message: is_active ? '批量启用用户成功' : '批量禁用用户成功'
    })
  } catch (error: any) {
    if (error.statusCode) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message
      })
      return
    }
    res.status(500).json({
      success: false,
      error: '批量更新用户状态失败'
    })
  }
}

router.get('/', getUsers)
router.get('/:id', getUserById)
router.post('/', createUser)
router.put('/:id', updateUser)
router.delete('/:id', deleteUser)
router.post('/batch/reset-password', batchResetPassword)
router.put('/batch/status', batchUpdateStatus)
router.post('/:id/reset-password', resetUserPassword)
router.put('/:id/status', updateUserStatus)

export default router