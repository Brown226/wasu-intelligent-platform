import { query } from '../utils/db.js';

export interface ConversationPin {
  id: string;
  user_id: string;
  conversation_id: string;
  assistant_id: string;
  is_pinned: boolean;
  created_at: Date;
  updated_at: Date;
}

// 初始化数据库表
export async function initConversationPinsTable(): Promise<void> {
  // 分步骤执行SQL，先创建表，再创建索引（如果需要）
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS user_conversation_pins (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      conversation_id VARCHAR(255) NOT NULL,
      assistant_id VARCHAR(255) NOT NULL,
      is_pinned BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, conversation_id, assistant_id)
    );
  `;
  
  try {
    await query(createTableSQL);
    console.log('user_conversation_pins 表创建成功');
    
    // 可以在这里添加索引创建，但暂时注释掉以避免可能的错误
    /*
    const createIndexesSQL = `
      CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_user ON user_conversation_pins(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_conversation ON user_conversation_pins(conversation_id);
      CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_assistant ON user_conversation_pins(assistant_id);
      CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_pinned ON user_conversation_pins(is_pinned);
    `;
    await query(createIndexesSQL);
    console.log('user_conversation_pins 索引创建成功');
    */
  } catch (error: any) {
    console.error('初始化 user_conversation_pins 表失败:', error.message, { error });
    // 不抛出错误，允许继续执行
  }
}

export async function setConversationPin(
  userId: string,
  conversationId: string,
  assistantId: string,
  isPinned: boolean
): Promise<void> {
  // 确保表存在
  await initConversationPinsTable();
  
  try {
    const existingPin = await getConversationPin(userId, conversationId, assistantId);
    
    if (existingPin) {
      // 更新现有记录
      await query(
        `UPDATE user_conversation_pins 
         SET is_pinned = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = $2 AND conversation_id = $3 AND assistant_id = $4`,
        [isPinned, userId, conversationId, assistantId]
      );
      console.log('更新对话置顶状态成功:', { userId, conversationId, assistantId, isPinned });
    } else {
      // 创建新记录，生成唯一ID
      const uniqueId = `${userId}-${conversationId}-${assistantId}`;
      await query(
        `INSERT INTO user_conversation_pins (id, user_id, conversation_id, assistant_id, is_pinned) 
         VALUES ($1, $2, $3, $4, $5)`,
        [uniqueId, userId, conversationId, assistantId, isPinned]
      );
      console.log('创建对话置顶状态成功:', { userId, conversationId, assistantId, isPinned });
    }
  } catch (error: any) {
    console.error('设置对话置顶状态失败:', error.message, {
      userId, conversationId, assistantId, isPinned, error
    });
    // 不抛出错误，允许继续执行
  }
}

export async function getConversationPin(
  userId: string,
  conversationId: string,
  assistantId: string
): Promise<ConversationPin | null> {
  // 确保表存在
  await initConversationPinsTable();
  
  try {
    const result = await query(
      `SELECT * FROM user_conversation_pins 
       WHERE user_id = $1 AND conversation_id = $2 AND assistant_id = $3`,
      [userId, conversationId, assistantId]
    );
    
    return result.rows.length > 0 ? result.rows[0] : null;
  } catch (error: any) {
    console.error('获取对话置顶状态失败:', error.message, {
      userId, conversationId, assistantId, error
    });
    return null;
  }
}

export async function getPinnedConversations(
  userId: string,
  assistantId: string
): Promise<ConversationPin[]> {
  try {
    // 确保表存在
    await initConversationPinsTable();
    
    const result = await query(
      `SELECT * FROM user_conversation_pins 
       WHERE user_id = $1 AND assistant_id = $2 AND is_pinned = true`,
      [userId, assistantId]
    );
    
    return result.rows;
  } catch (error) {
    console.error('获取置顶对话列表失败:', error, {
      userId,
      assistantId
    });
    // 如果发生错误，返回空数组，避免影响正常的对话列表获取
    return [];
  }
}

export async function deleteConversationPin(
  userId: string,
  conversationId: string,
  assistantId: string
): Promise<void> {
  // 确保表存在
  await initConversationPinsTable();
  
  await query(
    `DELETE FROM user_conversation_pins 
     WHERE user_id = $1 AND conversation_id = $2 AND assistant_id = $3`,
    [userId, conversationId, assistantId]
  );
}