import { query } from '../utils/db.js';

export interface ConversationTitle {
  id: string;
  user_id: string;
  conversation_id: string;
  assistant_id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

// 初始化数据库表
export async function initConversationTitlesTable(): Promise<void> {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS user_conversation_titles (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      conversation_id VARCHAR(255) NOT NULL,
      assistant_id VARCHAR(255) NOT NULL,
      title VARCHAR(500) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, conversation_id, assistant_id)
    );
  `;

  try {
    await query(createTableSQL);
    console.log('user_conversation_titles 表确保存在');
  } catch (error: any) {
    console.error('初始化 user_conversation_titles 表失败:', error.message, { error });
  }
}

export async function setConversationTitle(
  userId: string,
  conversationId: string,
  assistantId: string,
  title: string
): Promise<void> {
  await initConversationTitlesTable();

  try {
    const existingTitle = await getConversationTitle(userId, conversationId, assistantId);

    if (existingTitle) {
      await query(
        `UPDATE user_conversation_titles
         SET title = $1, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $2 AND conversation_id = $3 AND assistant_id = $4`,
        [title, userId, conversationId, assistantId]
      );
      console.log('更新对话标题成功:', { userId, conversationId, assistantId, title });
    } else {
      const uniqueId = `${userId}-${conversationId}-${assistantId}`;
      await query(
        `INSERT INTO user_conversation_titles (id, user_id, conversation_id, assistant_id, title)
         VALUES ($1, $2, $3, $4, $5)`,
        [uniqueId, userId, conversationId, assistantId, title]
      );
      console.log('创建对话标题成功:', { userId, conversationId, assistantId, title });
    }
  } catch (error: any) {
    console.error('设置对话标题失败:', error.message, {
      userId, conversationId, assistantId, title, error
    });
    throw error;
  }
}

export async function getConversationTitle(
  userId: string,
  conversationId: string,
  assistantId: string
): Promise<ConversationTitle | null> {
  await initConversationTitlesTable();

  try {
    const result = await query(
      `SELECT * FROM user_conversation_titles
       WHERE user_id = $1 AND conversation_id = $2 AND assistant_id = $3`,
      [userId, conversationId, assistantId]
    );

    return result.rows.length > 0 ? result.rows[0] : null;
  } catch (error: any) {
    console.error('获取对话标题失败:', error.message, {
      userId, conversationId, assistantId, error
    });
    return null;
  }
}

export async function getConversationTitles(
  userId: string,
  assistantId: string
): Promise<ConversationTitle[]> {
  try {
    await initConversationTitlesTable();

    const result = await query(
      `SELECT * FROM user_conversation_titles
       WHERE user_id = $1 AND assistant_id = $2`,
      [userId, assistantId]
    );

    return result.rows;
  } catch (error) {
    console.error('获取对话标题列表失败:', error, {
      userId,
      assistantId
    });
    return [];
  }
}

export async function deleteConversationTitle(
  userId: string,
  conversationId: string,
  assistantId: string
): Promise<void> {
  await initConversationTitlesTable();

  await query(
    `DELETE FROM user_conversation_titles
     WHERE user_id = $1 AND conversation_id = $2 AND assistant_id = $3`,
    [userId, conversationId, assistantId]
  );
}
