-- 添加 conversation_id 字段到 conversation_logs 表
ALTER TABLE conversation_logs ADD COLUMN IF NOT EXISTS conversation_id VARCHAR(255);

-- 为已有的记录填充 conversation_id（使用 session_id）
UPDATE conversation_logs SET conversation_id = session_id WHERE conversation_id IS NULL;

-- 设置 conversation_id 为非空
ALTER TABLE conversation_logs ALTER COLUMN conversation_id SET NOT NULL;

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_conversation_logs_conversation ON conversation_logs(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_user ON conversation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_assistant ON conversation_logs(secondary_assistant_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_created_at ON conversation_logs(created_at DESC);
