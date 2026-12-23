-- 扩展二级助手表以支持平台API配置
ALTER TABLE secondary_assistants
  ADD COLUMN IF NOT EXISTS platform VARCHAR(50),
  ADD COLUMN IF NOT EXISTS api_url VARCHAR(255),
  ADD COLUMN IF NOT EXISTS api_key TEXT,
  ADD COLUMN IF NOT EXISTS user_identifier VARCHAR(100),
  ADD COLUMN IF NOT EXISTS last_sync_time TIMESTAMP,
  ADD COLUMN IF NOT EXISTS sync_status VARCHAR(20) DEFAULT 'idle',
  ADD COLUMN IF NOT EXISTS sync_error TEXT;

-- 为常用查询添加索引
CREATE INDEX IF NOT EXISTS idx_secondary_assistants_platform ON secondary_assistants(platform);
CREATE INDEX IF NOT EXISTS idx_secondary_assistants_sync_status ON secondary_assistants(sync_status);

