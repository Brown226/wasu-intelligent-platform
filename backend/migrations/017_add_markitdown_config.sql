-- 迁移 017: 添加 MarkItDown 工具配置
-- 创建时间：2026-03-06
-- 描述：为 tools 表添加 JSONB 配置字段，用于存储 MarkItDown 的本地/远程模式配置

-- 1. 为 tools 表添加 config 字段（如果不存在）
ALTER TABLE tools 
ADD COLUMN IF NOT EXISTS config JSONB DEFAULT '{}';

-- 2. 添加注释说明
COMMENT ON COLUMN tools.config IS '工具配置信息（JSON 格式），MarkItDown 包含：use_local, python_path, venv_path, api_url 等';

-- 3. 更新或插入 MarkItDown 工具配置
-- 注意：生产环境中如果使用本地模式（use_local: true），api_url 不影响功能
-- 如果使用远程模式，请通过管理界面配置正确的服务地址
INSERT INTO tools (name, display_name, api_url, is_active, config, created_at, updated_at)
VALUES (
  'markitdown',
  'MarkItDown 文件转换',
  '${MARKITDOWN_API_URL:-http://markitdown:8000}',
  true,
  '{
    "use_local": true,
    "python_path": "python",
    "venv_path": "./markitdown-venv",
    "api_url": "${MARKITDOWN_API_URL:-http://markitdown:8000}",
    "timeout": 60,
    "max_concurrent": 5,
    "supported_formats": ["pdf", "docx", "doc", "pptx", "ppt", "xlsx", "xls", "txt", "md", "csv", "json", "xml", "html", "epub", "msg", "zip", "png", "jpg", "jpeg", "gif", "svg", "webp", "mp3", "wav", "m4a"]
  }'::jsonb,
  NOW(),
  NOW()
)
ON CONFLICT (name) 
DO UPDATE SET
  display_name = EXCLUDED.display_name,
  api_url = EXCLUDED.api_url,
  is_active = EXCLUDED.is_active,
  config = EXCLUDED.config,
  updated_at = NOW();

-- 4. 创建索引以加速 JSONB 查询（可选）
CREATE INDEX IF NOT EXISTS idx_tools_config ON tools USING GIN (config);

-- 5. 验证迁移
SELECT name, display_name, is_active, config->>'use_local' as use_local_mode 
FROM tools 
WHERE name = 'markitdown';
