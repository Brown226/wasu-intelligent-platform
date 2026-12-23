-- 创建工具使用日志表
CREATE TABLE IF NOT EXISTS tool_usage_logs (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id VARCHAR(36) NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  user_id VARCHAR(50) NOT NULL,
  file_name VARCHAR(255),
  file_size BIGINT,
  status VARCHAR(20) NOT NULL,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tool_logs_user ON tool_usage_logs(user_id);
CREATE INDEX idx_tool_logs_tool ON tool_usage_logs(tool_id);
CREATE INDEX idx_tool_logs_created ON tool_usage_logs(created_at);
CREATE INDEX idx_tool_logs_status ON tool_usage_logs(status);
