import { query } from '../utils/db.js'

export interface Tool {
  id: string
  name: string
  display_name: string
  api_url: string
  description: string | null
  is_active: boolean
  config: Record<string, any> | null
  created_at: Date
  updated_at: Date
}

export interface CreateToolDto {
  name: string
  display_name: string
  api_url: string
  description?: string
  is_active?: boolean
  config?: Record<string, any>
}

export interface UpdateToolDto {
  display_name?: string
  api_url?: string
  description?: string
  is_active?: boolean
  config?: Record<string, any>
}

export interface ToolUsageLogDto {
  tool_id: string
  user_id: string
  input_data?: string
  output_data?: string
  status: 'success' | 'failed'
  error_message?: string
}

export class ToolService {
  async getAllTools(): Promise<Tool[]> {
    const result = await query('SELECT * FROM tools ORDER BY created_at DESC')
    return result.rows
  }

  async getActiveTools(): Promise<Tool[]> {
    const result = await query('SELECT * FROM tools WHERE is_active = true ORDER BY created_at DESC')
    return result.rows
  }

  async getToolByName(name: string): Promise<Tool | null> {
    const result = await query('SELECT * FROM tools WHERE name = $1', [name])
    if (result.rows.length === 0) {
      return null
    }
    return result.rows[0]
  }

  /**
   * 获取工具的配置信息
   */
  async getToolConfig(name: string): Promise<Record<string, any> | null> {
    const result = await query(
      'SELECT config FROM tools WHERE name = $1 AND is_active = true',
      [name]
    )
    if (result.rows.length === 0 || !result.rows[0].config) {
      return null
    }
    return result.rows[0].config
  }

  /**
   * 更新工具配置
   */
  async updateToolConfig(name: string, config: Record<string, any>): Promise<boolean> {
    const result = await query(
      `UPDATE tools 
       SET config = COALESCE(config, '{}'::jsonb) || $2::jsonb, updated_at = CURRENT_TIMESTAMP
       WHERE name = $1`,
      [name, JSON.stringify(config)]
    )
    return result.rowCount !== null && result.rowCount > 0
  }

  async getToolById(id: string): Promise<Tool | null> {
    const result = await query('SELECT * FROM tools WHERE id = $1', [id])
    if (result.rows.length === 0) {
      return null
    }
    return result.rows[0]
  }

  async createTool(tool: CreateToolDto): Promise<Tool> {
    const result = await query(
      `INSERT INTO tools (name, display_name, api_url, description, is_active, config)
       VALUES ($1, $2, $3, $4, COALESCE($5, true), $6)
       RETURNING *`,
      [tool.name, tool.display_name, tool.api_url, tool.description || null, tool.is_active, tool.config || '{}']
    )
    return result.rows[0]
  }

  async updateTool(id: string, tool: UpdateToolDto): Promise<Tool> {
    const updates: string[] = []
    const values: any[] = []
    let paramIndex = 1

    if (tool.display_name !== undefined) {
      updates.push(`display_name = $${paramIndex++}`)
      values.push(tool.display_name)
    }
    if (tool.api_url !== undefined) {
      updates.push(`api_url = $${paramIndex++}`)
      values.push(tool.api_url)
    }
    if (tool.description !== undefined) {
      updates.push(`description = $${paramIndex++}`)
      values.push(tool.description)
    }
    if (tool.is_active !== undefined) {
      updates.push(`is_active = $${paramIndex++}`)
      values.push(tool.is_active)
    }
    if (tool.config !== undefined) {
      updates.push(`config = COALESCE(config, '{}'::jsonb) || $${paramIndex++}::jsonb`)
      values.push(JSON.stringify(tool.config))
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`)
    values.push(id)

    const result = await query(
      `UPDATE tools SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    )

    if (result.rows.length === 0) {
      throw new Error('Tool not found')
    }

    return result.rows[0]
  }

  async deleteTool(id: string): Promise<void> {
    const result = await query('DELETE FROM tools WHERE id = $1', [id])
    if (result.rowCount === 0) {
      throw new Error('Tool not found')
    }
  }

  async logUsage(log: ToolUsageLogDto): Promise<void> {
    await query(
      `INSERT INTO tool_usage_logs (tool_id, user_id, input_data, output_data, status, error_message)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [log.tool_id, log.user_id, log.input_data || null, log.output_data || null, log.status, log.error_message || null]
    )
  }

  async getUsageLogs(filters?: {
    tool_id?: string
    user_id?: string
    status?: string
    limit?: number
    offset?: number
  }): Promise<any[]> {
    const conditions: string[] = []
    const values: any[] = []
    let paramIndex = 1

    if (filters?.tool_id) {
      conditions.push(`tul.tool_id = $${paramIndex++}`)
      values.push(filters.tool_id)
    }
    if (filters?.user_id) {
      conditions.push(`tul.user_id = $${paramIndex++}`)
      values.push(filters.user_id)
    }
    if (filters?.status) {
      conditions.push(`tul.status = $${paramIndex++}`)
      values.push(filters.status)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const limitClause = filters?.limit ? `LIMIT ${filters.limit}` : ''
    const offsetClause = filters?.offset ? `OFFSET ${filters.offset}` : ''

    const result = await query(
      `SELECT tul.*, t.name as tool_name, t.display_name as tool_display_name
       FROM tool_usage_logs tul
       JOIN tools t ON tul.tool_id = t.id
       ${whereClause}
       ORDER BY tul.created_at DESC
       ${limitClause} ${offsetClause}`,
      values
    )

    return result.rows
  }
}

export const toolService = new ToolService()
