-- 为 conversation_logs 表添加附件和元数据字段
ALTER TABLE conversation_logs 
ADD COLUMN IF NOT EXISTS attachments JSONB,
ADD COLUMN IF NOT EXISTS metadata JSONB;

-- 添加注释
COMMENT ON COLUMN conversation_logs.attachments IS '消息附件信息，包含文件名、类型、大小等';
COMMENT ON COLUMN conversation_logs.metadata IS '消息元数据，包含文件上下文等额外信息';
