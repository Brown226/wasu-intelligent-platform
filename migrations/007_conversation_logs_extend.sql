-- 扩展对话日志表以支持二级助手关联与消息类型
ALTER TABLE conversation_logs
  ADD COLUMN IF NOT EXISTS secondary_assistant_id UUID,
  ADD COLUMN IF NOT EXISTS message_type VARCHAR(20);

-- 添加外键约束（如果二级助手存在）
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'secondary_assistants') THEN
    ALTER TABLE conversation_logs
      ADD CONSTRAINT fk_conversation_logs_secondary
      FOREIGN KEY (secondary_assistant_id) REFERENCES secondary_assistants(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_conversation_logs_secondary ON conversation_logs(secondary_assistant_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_platform ON conversation_logs(platform);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_created_at ON conversation_logs(created_at);

