-- ==============================================
-- 数据库初始化脚本 - 完整版本
-- ==============================================
-- 此脚本包含所有必要的表创建和数据初始化
-- 由Docker容器启动时自动执行

-- ==============================================
-- 创建基础表结构
-- ==============================================

-- 创建部门表
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(20) NOT NULL,
    display_order INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    department_id INTEGER NOT NULL REFERENCES departments(id),
    display_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- 创建用户角色表
CREATE TABLE IF NOT EXISTS user_roles (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, role)
);

-- 创建一级助手表
CREATE TABLE IF NOT EXISTS primary_assistants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- 创建二级助手表
CREATE TABLE IF NOT EXISTS secondary_assistants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    primary_assistant_id UUID NOT NULL REFERENCES primary_assistants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    url TEXT NOT NULL,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    platform VARCHAR(50),
    api_url TEXT,
    api_key TEXT,
    user_identifier VARCHAR(255),
    last_sync_time TIMESTAMP,
    sync_status VARCHAR(20),
    sync_error TEXT,
    conversation_id VARCHAR(255),
    mode VARCHAR(20),
    description TEXT
);

-- 为二级助手表添加功能描述字段
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS platform VARCHAR(50);
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS api_url TEXT;
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS api_key TEXT;
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS user_identifier VARCHAR(255);
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS last_sync_time TIMESTAMP;
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS sync_status VARCHAR(20);
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS sync_error TEXT;
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS conversation_id VARCHAR(255);
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS mode VARCHAR(20);

-- 创建部门权限配置表
CREATE TABLE IF NOT EXISTS department_permissions (
    id SERIAL PRIMARY KEY,
    department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    primary_assistant_id UUID NOT NULL REFERENCES primary_assistants(id) ON DELETE CASCADE,
    is_custom BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(department_id, primary_assistant_id)
);

-- 创建登录日志表
CREATE TABLE IF NOT EXISTS login_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    ip_address VARCHAR(45) NOT NULL,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_agent TEXT,
    logout_time TIMESTAMP
);

-- 创建用户对话置顶状态表
CREATE TABLE IF NOT EXISTS user_conversation_pins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    conversation_id VARCHAR(255) NOT NULL,
    assistant_id VARCHAR(255) NOT NULL,
    is_pinned BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, conversation_id, assistant_id)
);

-- 创建对话日志表
CREATE TABLE IF NOT EXISTS conversation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    platform VARCHAR(50),
    message_content TEXT,
    response_content TEXT,
    tokens INTEGER,
    latency INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    secondary_assistant_id UUID REFERENCES secondary_assistants(id) ON DELETE CASCADE,
    message_type VARCHAR(20),
    session_id VARCHAR(255),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    conversation_id VARCHAR(255)
);

-- 修复ID默认值
ALTER TABLE conversation_logs ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE user_conversation_pins ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- 添加缺失的字段（如果不存在）
ALTER TABLE conversation_logs ADD COLUMN IF NOT EXISTS platform VARCHAR(50);
ALTER TABLE conversation_logs ADD COLUMN IF NOT EXISTS tokens INTEGER;
ALTER TABLE conversation_logs ADD COLUMN IF NOT EXISTS latency INTEGER;
ALTER TABLE conversation_logs ADD COLUMN IF NOT EXISTS message_type VARCHAR(20);
ALTER TABLE conversation_logs ADD COLUMN IF NOT EXISTS session_id VARCHAR(255);
ALTER TABLE conversation_logs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE conversation_logs ADD COLUMN IF NOT EXISTS conversation_id VARCHAR(255);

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

-- 创建工具使用日志表
CREATE TABLE IF NOT EXISTS tool_usage_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tool_id VARCHAR(36) NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
    input_data TEXT,
    output_data TEXT,
    status VARCHAR(20) DEFAULT 'success',
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================
-- 创建索引
-- ==============================================

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_department ON users(department_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_secondary_primary ON secondary_assistants(primary_assistant_id);
CREATE INDEX IF NOT EXISTS idx_dept_perm_dept ON department_permissions(department_id);
CREATE INDEX IF NOT EXISTS idx_dept_perm_assistant ON department_permissions(primary_assistant_id);
CREATE INDEX IF NOT EXISTS idx_login_logs_user ON login_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_login_logs_time ON login_logs(login_time);
CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_user ON user_conversation_pins(user_id);
CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_conversation ON user_conversation_pins(conversation_id);
CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_assistant ON user_conversation_pins(assistant_id);
CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_pinned ON user_conversation_pins(is_pinned);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_conversation ON conversation_logs(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_user ON conversation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_assistant ON conversation_logs(secondary_assistant_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_created_at ON conversation_logs(created_at DESC);
CREATE INDEX idx_tools_name ON tools(name);
CREATE INDEX idx_tools_active ON tools(is_active);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_user ON tool_usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_tool ON tool_usage_logs(tool_id);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_created_at ON tool_usage_logs(created_at DESC);

-- ==============================================
-- 初始化数据
-- ==============================================

-- 初始化17个部门数据
INSERT INTO departments (code, name, category, display_order) VALUES
('①', '分公司领导、副总工程师、专家委员会', 'leadership', 1),
('②', '党群工作部', 'functional', 2),
('③', '综合办公室', 'functional', 3),
('④', '设计管理部', 'leadership', 4),
('⑤', '人力资源部', 'functional', 5),
('⑥', '财务部', 'functional', 6),
('⑦', '技术质量部', 'functional', 7),
('⑧', '档案信息中心', 'functional', 8),
('⑨', '纪检监督部', 'functional', 9),
('⑩', '核电工艺所', 'production', 10),
('⑪', '电气自动化所', 'production', 11),
('⑫', '建筑结构所', 'production', 12),
('⑬', '电力工程研究设计所', 'production', 13),
('⑭', '核工程研究设计所', 'production', 14),
('⑮', '工程经济所', 'production', 15),
('⑯', '工程部', 'production', 16),
('⑰', '其他', 'functional', 17)
ON CONFLICT (code) DO NOTHING;

-- 插入默认的MarkItDown工具配置
-- 生产环境：Docker内部使用 markitdown:8000，外部访问使用 服务器IP:8090
INSERT INTO tools (name, display_name, api_url, description, is_active) VALUES
('markitdown', 'MarkItDown', 'http://markitdown:8000', '将各种格式的文档转换为Markdown格式', true)
ON CONFLICT (name) DO NOTHING;

-- ==============================================
-- 验证表创建成功
-- ==============================================

-- 显示所有表
\dt

-- 显示部门数据
SELECT 'Departments initialized:' as info;
SELECT * FROM departments ORDER BY display_order;

-- 显示工具数据
SELECT 'Tools initialized:' as info;
SELECT * FROM tools;
