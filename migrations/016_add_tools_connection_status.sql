-- 为tools表添加连接状态字段
ALTER TABLE tools 
ADD COLUMN IF NOT EXISTS connection_status VARCHAR(20) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS last_connection_time TIMESTAMP DEFAULT NULL,
ADD COLUMN IF NOT EXISTS connection_error TEXT DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_tools_connection_status ON tools(connection_status);
