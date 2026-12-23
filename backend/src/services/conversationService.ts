import { query } from '../utils/db'

export interface Conversation {
  id: string
  user_id: string
  assistant_id: string
  title?: string
  created_at: Date
  updated_at: Date
}

export const createConversationLog = async (
  conversationId: string,
  userId: string,
  assistantId: string,
  message: string,
  response: string
) => {
  try {
    await query(
      `INSERT INTO conversation_logs (conversation_id, user_id, assistant_id, message, response, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [conversationId, userId, assistantId, message, response]
    )
  } catch (error) {
    console.error('创建会话日志失败:', error)
    throw error
  }
}

export const getConversation = async (conversationId: string): Promise<Conversation | null> => {
  try {
    const result = await query(
      `SELECT * FROM conversations WHERE id = $1`,
      [conversationId]
    )
    return result.rows[0] || null
  } catch (error) {
    console.error('获取会话失败:', error)
    throw error
  }
}

export const getConversationLogs = async (conversationId: string) => {
  try {
    const result = await query(
      `SELECT * FROM conversation_logs WHERE conversation_id = $1 ORDER BY created_at ASC`,
      [conversationId]
    )
    return result.rows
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

const conversationService = {
  createConversationLog,
  getConversation,
  getConversationLogs,
  deleteConversationLogs
}

export default conversationService