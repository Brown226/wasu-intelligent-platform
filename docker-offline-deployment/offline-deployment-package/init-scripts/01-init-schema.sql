-- ==============================================
-- 数据库初始化脚本 - 完整版
-- 智能化平台 - 所有表结构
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

-- 创建二级助手表（包含所有字段）
CREATE TABLE IF NOT EXISTS secondary_assistants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    primary_assistant_id UUID NOT NULL REFERENCES primary_assistants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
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
    mode VARCHAR(20)
);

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

-- 创建用户会话表
CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT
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

-- 创建对话日志表（包含所有字段）
CREATE TABLE IF NOT EXISTS conversation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    secondary_assistant_id UUID REFERENCES secondary_assistants(id) ON DELETE CASCADE,
    conversation_id VARCHAR(255) NOT NULL,
    message_content TEXT,
    response_content TEXT,
    platform VARCHAR(50),
    tokens INTEGER,
    latency INTEGER,
    message_type VARCHAR(20),
    session_id VARCHAR(255),
    attachments JSONB,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建工具配置表
CREATE TABLE IF NOT EXISTS tools (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    api_url VARCHAR(500) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    connection_status VARCHAR(20) DEFAULT NULL,
    last_connection_time TIMESTAMP DEFAULT NULL,
    connection_error TEXT DEFAULT NULL,
    config JSONB DEFAULT '{}',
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
    file_name VARCHAR(255),
    file_size BIGINT,
    status VARCHAR(20) DEFAULT 'success',
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建MarkItDown配置表
CREATE TABLE IF NOT EXISTS markitdown_config (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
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
CREATE INDEX IF NOT EXISTS idx_tools_name ON tools(name);
CREATE INDEX IF NOT EXISTS idx_tools_active ON tools(is_active);
CREATE INDEX IF NOT EXISTS idx_tools_connection_status ON tools(connection_status);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_user ON tool_usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_tool ON tool_usage_logs(tool_id);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_created_at ON tool_usage_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_status ON tool_usage_logs(status);

-- 添加注释
COMMENT ON COLUMN conversation_logs.attachments IS '消息附件信息，包含文件名、类型、大小等';
COMMENT ON COLUMN conversation_logs.metadata IS '消息元数据，包含文件上下文等额外信息';
COMMENT ON COLUMN tools.config IS '工具配置信息（JSON 格式），MarkItDown 包含：use_local, python_path, venv_path, api_url 等';
