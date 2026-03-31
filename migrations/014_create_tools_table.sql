-- 创建工具配置表
CREATE TABLE IF NOT EXISTS tools (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  api_url VARCHAR(500) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tools_name ON tools(name);
CREATE INDEX idx_tools_active ON tools(is_active);

-- 插入默认的MarkItDown工具配置
-- 生产环境：Docker内部使用 markitdown:8000，外部访问使用 服务器IP:8090
INSERT INTO tools (name, display_name, api_url, description, is_active) VALUES
('markitdown', 'MarkItDown', 'http://markitdown:8000', '将各种格式的文档转换为Markdown格式', true)
ON CONFLICT (name) DO NOTHING;
