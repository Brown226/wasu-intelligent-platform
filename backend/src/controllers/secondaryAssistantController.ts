import { Response } from 'express'
import { query } from '../utils/db.js'
import { createError } from '../middleware/errorHandler.js'
import { AuthRequest } from '../middleware/authMiddleware.js'
import { syncAssistantById, testConnectionById } from '../services/secondarySyncService.js'
import { encrypt, decrypt } from '../utils/crypto.js'
import { config } from '../config/config.js'

export const listSecondaryAssistants = async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(
      `SELECT id, primary_assistant_id, name, description, platform, api_url, api_key, user_identifier, conversation_id, last_sync_time, sync_status, sync_error, display_order, is_active, mode
       FROM secondary_assistants`
    )
    const rows = result.rows.map((r: any) => {
      let api_key_mask: string | null = null
      let has_api_key = false
      if (r.api_key) {
        has_api_key = true
        try {
          const plain = decrypt(r.api_key, config.apiKeySecret)
          const tail = plain.slice(-4)
          api_key_mask = `****${tail}`
        } catch {
          api_key_mask = '****'
        }
      }
      return {
        id: r.id,
        primary_assistant_id: r.primary_assistant_id,
        name: r.name,
        description: r.description,
        platform: r.platform,
        api_url: r.api_url,
        user_identifier: r.user_identifier,
        conversation_id: r.conversation_id,
        last_sync_time: r.last_sync_time,
        sync_status: r.sync_status,
        sync_error: r.sync_error,
        display_order: r.display_order,
        is_active: r.is_active,
        mode: r.mode,
        has_api_key,
        api_key_mask,
      }
    })
    res.json({ success: true, data: { assistants: rows } })
  } catch (error: any) {
    res.status(500).json({ success: false, error: '获取二级助手列表失败' })
  }
}

export const updateSecondaryAssistantApiConfig = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { primary_assistant_id, name, description, url, display_order, is_active, platform, api_url, api_key, user_identifier, conversation_id, mode } = req.body

    const updates: string[] = []
    const values: any[] = []
    let i = 1

    if (primary_assistant_id !== undefined) { updates.push(`primary_assistant_id = $${i++}`); values.push(primary_assistant_id) }
    if (name !== undefined) { updates.push(`name = $${i++}`); values.push(name) }
    if (description !== undefined) { updates.push(`description = $${i++}`); values.push(description) }
    if (url !== undefined) { updates.push(`url = $${i++}`); values.push(url) }
    if (display_order !== undefined) { updates.push(`display_order = $${i++}`); values.push(display_order) }
    if (is_active !== undefined) { updates.push(`is_active = $${i++}`); values.push(is_active) }
    if (platform !== undefined) { updates.push(`platform = $${i++}`); values.push(platform) }
    if (api_url !== undefined) { updates.push(`api_url = $${i++}`); values.push(api_url) }
    if (api_key !== undefined && api_key !== '') { updates.push(`api_key = $${i++}`); values.push(encrypt(api_key, config.apiKeySecret)) }
    if (user_identifier !== undefined) { updates.push(`user_identifier = $${i++}`); values.push(user_identifier) }
    if (conversation_id !== undefined) { updates.push(`conversation_id = $${i++}`); values.push(conversation_id) }
    if (mode !== undefined) { updates.push(`mode = $${i++}`); values.push(mode) }

    if (updates.length === 0) { throw createError('没有要更新的字段', 400) }
    values.push(id)

    await query(`UPDATE secondary_assistants SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${i}`, values)
    res.json({ success: true, message: '配置更新成功' })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, error: error.message })
    }
    res.status(500).json({ success: false, error: '更新配置失败' })
  }
}

export const triggerSyncSecondaryAssistant = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    await syncAssistantById(id)
    res.json({ success: true, message: '同步已完成' })
  } catch (error: any) {
    res.json({ success: false, error: error.message || '同步失败' })
  }
}

export const triggerTestConnection = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const result = await testConnectionById(id)
    res.json(result)
  } catch (error: any) {
    res.json({ success: false, error: error.message || '连接测试失败' })
  }
}

export const getSecondaryAssistantSyncStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const result = await query(`SELECT sync_status, last_sync_time, sync_error FROM secondary_assistants WHERE id = $1`, [id])
    if (result.rows.length === 0) { 
      return res.status(404).json({ success: false, error: '助手不存在' }) 
    }
    res.json({ success: true, data: result.rows[0] })
  } catch (error: any) {
    res.status(500).json({ success: false, error: '获取同步状态失败' })
  }
}

export const createSecondaryAssistant = async (req: AuthRequest, res: Response) => {
  try {
    const { primary_assistant_id, name, description, url, display_order, mode = 'embed', platform, api_url, api_key, user_identifier, conversation_id } = req.body
    
    // 验证必填字段
    if (!primary_assistant_id || !name || !url) {
      throw createError('主要助手ID、名称和链接地址为必填项', 400)
    }
    
    // 加密API密钥
    let encryptedApiKey = null
    if (api_key && api_key !== '') {
      encryptedApiKey = encrypt(api_key, config.apiKeySecret)
    }
    
    // 插入新的二级助手
    const result = await query(
      `INSERT INTO secondary_assistants (primary_assistant_id, name, description, url, display_order, mode, platform, api_url, api_key, user_identifier, conversation_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
      [primary_assistant_id, name, description, url, display_order, mode, platform, api_url, encryptedApiKey, user_identifier, conversation_id]
    )
    
    res.json({ success: true, message: '创建成功', data: { id: result.rows[0].id } })
  } catch (error: any) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, error: error.message })
    }
    res.status(500).json({ success: false, error: '创建失败' })
  }
}

export const deleteSecondaryAssistant = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    // 检查二级助手是否存在
    const checkResult = await query(
      `SELECT id FROM secondary_assistants WHERE id = $1`,
      [id]
    )
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: '二级助手不存在' })
    }
    
    // 删除二级助手
    await query(
      `DELETE FROM secondary_assistants WHERE id = $1`,
      [id]
    )
    
    res.json({ success: true, message: '二级助手删除成功' })
  } catch (error: any) {
    res.status(500).json({ success: false, error: '删除二级助手失败' })
  }
}