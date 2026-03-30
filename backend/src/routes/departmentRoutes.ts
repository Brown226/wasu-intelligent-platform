import express from 'express'
import { Response } from 'express'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { AuthRequest } from '../middleware/authMiddleware.js'

const router = express.Router()

export const getDepartments = async (req: express.Request, res: Response) => {
  try {
    const { page = 1, limit = 50, search } = req.query
    const offset = (Number(page) - 1) * Number(limit)

    let whereClause = ''
    const params: any[] = []
    let paramIndex = 1

    if (search) {
      whereClause = `WHERE d.name ILIKE $${paramIndex++} OR d.code ILIKE $${paramIndex++}`
      params.push(`%${search}%`, `%${search}%`)
    }

    const departmentsResult = await query(
      `SELECT d.id, d.name, d.code, d.category, d.display_order, d.created_at
       FROM departments d
       ${whereClause}
       ORDER BY d.display_order, d.code, d.name
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, Number(limit), offset]
    )

    const countResult = await query(
      `SELECT COUNT(*) as total
       FROM departments d
       ${whereClause}`,
      params
    )

    const total = parseInt(countResult.rows[0].total)
    const pages = Math.ceil(total / Number(limit))

    res.json({
      success: true,
      data: {
        departments: departmentsResult.rows,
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
      error: '获取部门列表失败'
    })
  }
}

export const getDepartmentById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    const result = await query(
      `SELECT d.id, d.name, d.code, d.category, d.display_order, d.created_at
       FROM departments d
       WHERE d.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      throw createError('部门不存在', 404)
    }

    const usersCountResult = await query(
      `SELECT COUNT(*) as count
       FROM users
       WHERE department_id = $1`,
      [id]
    )

    const department = result.rows[0]
    department.users_count = parseInt(usersCountResult.rows[0].count)

    res.json({
      success: true,
      data: department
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
      error: '获取部门详情失败'
    })
  }
}

export const createDepartment = async (req: AuthRequest, res: Response) => {
  try {
    const { name, code, description, parent_id } = req.body

    if (!name || !code) {
      throw createError('部门名称和代码是必填的', 400)
    }

    const existingDepartment = await query(
      'SELECT id FROM departments WHERE code = $1',
      [code]
    )

    if (existingDepartment.rows.length > 0) {
      throw createError('部门代码已存在', 400)
    }

    if (parent_id) {
      const parentExists = await query(
        'SELECT id FROM departments WHERE id = $1',
        [parent_id]
      )

      if (parentExists.rows.length === 0) {
        throw createError('父部门不存在', 400)
      }
    }

    const newDepartment = await query(
      `INSERT INTO departments (name, code, description, parent_id) 
       VALUES ($1, $2, $3, $4) 
       RETURNING *`,
      [name, code, description, parent_id || null]
    )

    res.status(201).json({
      success: true,
      data: newDepartment.rows[0]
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
      error: '创建部门失败'
    })
  }
}

export const updateDepartment = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { name, code, description, parent_id, is_active } = req.body

    const departmentExists = await query(
      'SELECT id FROM departments WHERE id = $1',
      [id]
    )

    if (departmentExists.rows.length === 0) {
      throw createError('部门不存在', 404)
    }

    if (code) {
      const existingDepartment = await query(
        'SELECT id FROM departments WHERE code = $1 AND id != $2',
        [code, id]
      )

      if (existingDepartment.rows.length > 0) {
        throw createError('部门代码已存在', 400)
      }
    }

    if (parent_id) {
      if (parent_id === id) {
        throw createError('部门不能设置自己为父部门', 400)
      }

      const parentExists = await query(
        'SELECT id FROM departments WHERE id = $1',
        [parent_id]
      )

      if (parentExists.rows.length === 0) {
        throw createError('父部门不存在', 400)
      }
    }

    const updateFields = []
    const params: any[] = []
    let paramIndex = 1

    if (name !== undefined) {
      updateFields.push(`name = $${paramIndex++}`)
      params.push(name)
    }

    if (code !== undefined) {
      updateFields.push(`code = $${paramIndex++}`)
      params.push(code)
    }

    if (description !== undefined) {
      updateFields.push(`description = $${paramIndex++}`)
      params.push(description)
    }

    if (parent_id !== undefined) {
      updateFields.push(`parent_id = $${paramIndex++}`)
      params.push(parent_id || null)
    }

    if (is_active !== undefined) {
      updateFields.push(`is_active = $${paramIndex++}`)
      params.push(is_active)
    }

    if (updateFields.length > 0) {
      updateFields.push(`updated_at = CURRENT_TIMESTAMP`)
      params.push(id)

      await query(
        `UPDATE departments SET ${updateFields.join(', ')} WHERE id = $${paramIndex}`,
        params
      )
    }

    const updatedDepartment = await query(
      `SELECT d.id, d.name, d.code, d.description, d.parent_id, d.is_active, d.created_at, d.updated_at,
              p.name as parent_name
       FROM departments d
       LEFT JOIN departments p ON d.parent_id = p.id
       WHERE d.id = $1`,
      [id]
    )

    res.json({
      success: true,
      data: updatedDepartment.rows[0]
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
      error: '更新部门失败'
    })
  }
}

export const deleteDepartment = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    const departmentExists = await query(
      'SELECT id FROM departments WHERE id = $1',
      [id]
    )

    if (departmentExists.rows.length === 0) {
      throw createError('部门不存在', 404)
    }

    const hasSubDepartments = await query(
      'SELECT id FROM departments WHERE parent_id = $1 AND is_active = TRUE',
      [id]
    )

    if (hasSubDepartments.rows.length > 0) {
      throw createError('该部门下还有子部门，无法删除', 400)
    }

    const hasUsers = await query(
      'SELECT id FROM users WHERE department_id = $1 AND is_active = TRUE',
      [id]
    )

    if (hasUsers.rows.length > 0) {
      throw createError('该部门下还有用户，无法删除', 400)
    }

    await query('UPDATE departments SET is_active = FALSE WHERE id = $1', [id])

    res.json({
      success: true,
      message: '部门已删除'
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
      error: '删除部门失败'
    })
  }
}

export const getDepartmentTree = async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(
      `SELECT d.id, d.name, d.code, d.description, d.parent_id, d.is_active,
              p.name as parent_name
       FROM departments d
       LEFT JOIN departments p ON d.parent_id = p.id
       WHERE d.is_active = TRUE
       ORDER BY d.code, d.name`
    )

    const departments = result.rows
    const departmentMap = new Map()
    const rootDepartments: any[] = []

    departments.forEach(dept => {
      departmentMap.set(dept.id, { ...dept, children: [] })
    })

    departments.forEach(dept => {
      if (dept.parent_id && departmentMap.has(dept.parent_id)) {
        departmentMap.get(dept.parent_id).children.push(departmentMap.get(dept.id))
      } else {
        rootDepartments.push(departmentMap.get(dept.id))
      }
    })

    res.json({
      success: true,
      data: rootDepartments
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
      error: '获取部门树失败'
    })
  }
}

router.get('/', getDepartments)
router.get('/tree', getDepartmentTree)
router.get('/:id', getDepartmentById)
router.post('/', createDepartment)
router.put('/:id', updateDepartment)
router.delete('/:id', deleteDepartment)

export default router