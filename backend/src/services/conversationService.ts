import { query } from '../utils/db.js'

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  thumbnail?: string;
  difyFileId?: string;
  extension?: string;
}

export interface MessageMetadata {
  thinking?: any;
  tokens?: number;
  latency?: number;
  model?: string;
  fileContext?: {
    fileName: string;
    fileSize: string;
  } | Array<{ fileName: string; fileSize: string }>;
}

export const createConversationLog = async (
  conversationId: string,
  userId: string,
  assistantId: string,
  message: string,
  response: string,
  attachments?: Attachment[],
  metadata?: MessageMetadata
) => {
  try {
    console.log('创建会话日志参数:', {
      conversationId,
      userId,
      assistantId,
      message: message?.substring(0, 50),
      response: response?.substring(0, 50),
      attachmentsCount: attachments?.length || 0,
      hasMetadata: !!metadata
    })
    await query(
      `INSERT INTO conversation_logs (conversation_id, user_id, secondary_assistant_id, message_content, response_content, attachments, metadata, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [conversationId, userId, assistantId, message, response, 
       attachments ? JSON.stringify(attachments) : null,
       metadata ? JSON.stringify(metadata) : null]
    )
    console.log('会话日志创建成功')
  } catch (error) {
    console.error('创建会话日志失败:', error)
    throw error
  }
}

export const getConversationLogs = async (conversationId: string) => {
  try {
    const result = await query(
      `SELECT * FROM conversation_logs WHERE conversation_id = $1 ORDER BY created_at ASC`,
      [conversationId]
    )
    // 解析 JSON 字段
    return result.rows.map(row => ({
      ...row,
      attachments: row.attachments ? (typeof row.attachments === 'string' ? JSON.parse(row.attachments) : row.attachments) : undefined,
      metadata: row.metadata ? (typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata) : undefined
    }))
  } catch (error) {
    console.error('获取会话日志失败:', error)
    throw error
  }
}

export const deleteConversationLogs = async (conversationId: string) => {
  try {
    await query(
      `DELETE FROM conversation_logs WHERE conversation_id = $1`,
      [conversationId]
    )
  } catch (error) {
    console.error('删除会话日志失败:', error)
    throw error
  }
}
