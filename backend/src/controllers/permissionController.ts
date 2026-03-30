import { Response } from 'express'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { AuthRequest } from '../middleware/authMiddleware.js'

export const getPermissions = async (req: AuthRequest, res: Response) => {
  try {
    // 获取所有部门和一级助手
    const [departments, assistants] = await Promise.all([
      query('SELECT id, code, name FROM departments ORDER BY display_order'),
      query('SELECT id, name FROM primary_assistants ORDER BY display_order'),
    ])

    // 获取所有权限配置
    const permissions = await query(
      `SELECT department_id, primary_assistant_id, is_custom
       FROM department_permissions`
    )

    // 构建权限映射，方便快速查找
    const permissionMap = new Map<string, boolean>();
    permissions.rows.forEach((perm: any) => {
      const key = `${perm.department_id}-${perm.primary_assistant_id}`;
      permissionMap.set(key, true);
    });

    // 构建权限矩阵
    const matrix: Record<string, Record<string, boolean>> = {};
    
    // 为每个部门初始化权限对象
    departments.rows.forEach((dept: any) => {
      matrix[dept.id] = {};
    });
    
    // 遍历所有部门和助手组合，构建完整的权限矩阵
    departments.rows.forEach((dept: any) => {
      assistants.rows.forEach((assistant: any) => {
        const key = `${dept.id}-${assistant.id}`;
        // 检查是否有权限记录，如果有则为true，否则为false
        matrix[dept.id][assistant.id] = permissionMap.has(key);
      });
    });

    res.json({
      success: true,
      data: {
        departments: departments.rows,
        assistants: assistants.rows,
        permissions: matrix,
      },
    })
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: '获取权限配置失败',
    })
  }
}

export const updatePermissions = async (req: AuthRequest, res: Response) => {
  try {
    const { permissions } = req.body

    if (!permissions || typeof permissions !== 'object') {
      throw createError('权限数据格式不正确', 400)
    }

    // 开始事务
    await query('BEGIN', [])

    try {
      // 先收集所有需要处理的部门和助手组合
      const allCombinations: Array<[string, string]> = []
      for (const [deptId, assistants] of Object.entries(permissions)) {
        if (typeof assistants === 'object' && assistants !== null) {
          for (const assistantId of Object.keys(assistants)) {
            allCombinations.push([deptId, assistantId])
          }
        }
      }

      // 删除这些组合的所有权限（包括默认权限和自定义权限）
      if (allCombinations.length > 0) {
        // 使用参数化查询删除所有相关权限
        const deleteQuery = `
          DELETE FROM department_permissions 
          WHERE (department_id, primary_assistant_id) IN (
            ${allCombinations.map((_, i) => `($${i*2+1}, $${i*2+2})`).join(', ')}
          )
        `
        const deleteParams = allCombinations.flat()
        await query(deleteQuery, deleteParams)
      }

      // 插入新的自定义权限
      for (const [deptId, assistants] of Object.entries(permissions)) {
        if (typeof assistants !== 'object' || assistants === null) continue

        for (const [assistantId, hasPermission] of Object.entries(assistants)) {
          if (hasPermission) {
            await query(
              `INSERT INTO department_permissions (department_id, primary_assistant_id, is_custom)
               VALUES ($1, $2, TRUE)
               ON CONFLICT (department_id, primary_assistant_id) 
               DO UPDATE SET is_custom = TRUE`,
              [deptId, assistantId]
            )
          }
        }
      }

      await query('COMMIT', [])

      res.json({
        success: true,
        message: '权限配置更新成功',
      })
    } catch (error) {
      await query('ROLLBACK', [])
      throw error
    }
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
      })
    }
    res.status(500).json({
      success: false,
      error: '更新权限配置失败',
    })
  }
}

export const resetDefaultPermissions = async (req: AuthRequest, res: Response) => {
  try {
    // 删除所有自定义权限
    await query('DELETE FROM department_permissions WHERE is_custom = TRUE', [])

    // 重新执行默认权限初始化函数
    await query('SELECT init_default_permissions()', [])

    res.json({
      success: true,
      message: '已重置为默认权限',
    })
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: '重置权限失败',
    })
  }
}

