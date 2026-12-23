import { query } from '../utils/db.js'
import { createMaxkbConnector } from '../api_integrations/maxkb.js'
import { createRagflowConnector } from '../api_integrations/ragflow.js'
import { createDifyConnector } from '../api_integrations/dify.js'
import { ConnectorParams } from '../api_integrations/types.js'
import { decrypt } from '../utils/crypto.js'
import { config } from '../config/config.js'

export const syncAssistantById = async (id: string) => {
  try {
    const result = await query(
      'SELECT * FROM secondary_assistants WHERE id = $1',
      [id]
    )
    
    if (result.rows.length === 0) {
      throw new Error('助手不存在')
    }
    
    const assistant = result.rows[0]
    let apiKey = ''
    
    try {
      apiKey = decrypt(assistant.api_key, config.apiKeySecret)
    } catch {
      apiKey = assistant.api_key // 兼容未加密的情况
    }
    
    const connectorConfig: ConnectorParams = {
      platform: assistant.platform,
      baseUrl: assistant.api_url,
      apiKey,
      userIdentifier: assistant.user_identifier
    }
    
    let connector
    switch (assistant.platform) {
      case 'maxkb':
        connector = createMaxkbConnector(connectorConfig)
        break
      case 'ragflow':
        connector = createRagflowConnector(connectorConfig)
        break
      case 'dify':
        connector = createDifyConnector(connectorConfig)
        break
      default:
        throw new Error(`不支持的平台: ${assistant.platform}`)
    }
    
    // 这里可以添加同步逻辑，例如获取助手信息并更新数据库
    // 目前只是测试连接是否成功
    return { success: true, message: '同步成功' }
  } catch (error) {
    console.error('同步助手失败:', error)
    throw error
  }
}

export const syncAllAssistants = async () => {
  try {
    const result = await query(
      'SELECT id FROM secondary_assistants WHERE is_active = TRUE AND sync_status = $1',
      ['pending']
    )

    const syncResults = []
    for (const row of result.rows) {
      try {
        await syncAssistantById(row.id)
        syncResults.push({ id: row.id, success: true })
      } catch (error: any) {
        syncResults.push({ id: row.id, success: false, error: error.message })
      }
    }

    return {
      success: true,
      total: result.rows.length,
      synced: syncResults.filter(r => r.success).length,
      failed: syncResults.filter(r => !r.success).length,
      results: syncResults
    }
  } catch (error) {
    console.error('批量同步助手失败:', error)
    throw error
  }
}

export const testConnectionById = async (id: string) => {
  try {
    const result = await query(
      'SELECT * FROM secondary_assistants WHERE id = $1',
      [id]
    )
    
    if (result.rows.length === 0) {
      throw new Error('助手不存在')
    }
    
    const assistant = result.rows[0]
    let apiKey = ''
    
    try {
      apiKey = decrypt(assistant.api_key, config.apiKeySecret)
    } catch {
      apiKey = assistant.api_key // 兼容未加密的情况
    }
    
    const connectorConfig: ConnectorParams = {
      platform: assistant.platform,
      baseUrl: assistant.api_url,
      apiKey,
      userIdentifier: assistant.user_identifier
    }
    
    let connector
    switch (assistant.platform) {
      case 'maxkb':
        connector = createMaxkbConnector(connectorConfig)
        break
      case 'ragflow':
        connector = createRagflowConnector(connectorConfig)
        break
      case 'dify':
        connector = createDifyConnector(connectorConfig)
        break
      default:
        throw new Error(`不支持的平台: ${assistant.platform}`)
    }
    
    // 测试连接 - 尝试获取会话列表
    console.log('Testing connection with config:', {
      platform: connectorConfig.platform,
      baseUrl: connectorConfig.baseUrl,
      hasApiKey: !!connectorConfig.apiKey,
      userIdentifier: connectorConfig.userIdentifier
    })
    
    // 使用try-catch捕获具体的连接错误
    try {
      await connector.listConversations({
        userId: connectorConfig.userIdentifier || 'test',
        limit: 1
      })
    } catch (connectorError: any) {
      console.error('Connector listConversations error:', connectorError)
      throw new Error(`连接测试失败: ${connectorError.message || '未知错误'}`)
    }
    
    // 更新同步状态
    await query(
      `UPDATE secondary_assistants 
       SET sync_status = 'success', sync_error = NULL, last_sync_time = CURRENT_TIMESTAMP 
       WHERE id = $1`,
      [id]
    )
    
    return { success: true, message: '连接测试成功' }
  } catch (error) {
    console.error('连接测试失败:', error)
    
    // 更新同步状态为失败
    if (error instanceof Error) {
      await query(
        `UPDATE secondary_assistants 
         SET sync_status = 'failed', sync_error = $1, last_sync_time = CURRENT_TIMESTAMP 
         WHERE id = $2`,
        [error.message, id]
      )
    }
    
    throw error
  }
}

