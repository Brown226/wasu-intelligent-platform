-- ==============================================
-- 智能化平台 - 数据库完整初始化脚本
-- ==============================================
-- 版本: 完整版 v2.0
-- 包含所有表、字段、索引和初始数据
-- 用于 Docker 部署

-- ==============================================
-- 1. 创建基础表结构
-- ==============================================

-- 部门表
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(20) NOT NULL,
    display_order INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户表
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

-- 用户角色表
CREATE TABLE IF NOT EXISTS user_roles (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, role)
);

-- 一级助手表
CREATE TABLE IF NOT EXISTS primary_assistants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- 二级助手表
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

-- 部门权限配置表
CREATE TABLE IF NOT EXISTS department_permissions (
    id SERIAL PRIMARY KEY,
    department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    primary_assistant_id UUID NOT NULL REFERENCES primary_assistants(id) ON DELETE CASCADE,
    is_custom BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(department_id, primary_assistant_id)
);

-- 登录日志表
CREATE TABLE IF NOT EXISTS login_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    ip_address VARCHAR(45) NOT NULL,
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_agent TEXT,
    logout_time TIMESTAMP
);

-- 用户对话置顶状态表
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

-- 对话日志表
CREATE TABLE IF NOT EXISTS conversation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id VARCHAR(255) NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    secondary_assistant_id UUID NOT NULL REFERENCES secondary_assistants(id) ON DELETE CASCADE,
    message_content TEXT NOT NULL,
    response_content TEXT NOT NULL,
    attachments JSONB,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 工具配置表
CREATE TABLE IF NOT EXISTS tools (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    api_url VARCHAR(500) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    config JSONB DEFAULT '{}',
    connection_status VARCHAR(20) DEFAULT NULL,
    last_connection_time TIMESTAMP DEFAULT NULL,
    connection_error TEXT DEFAULT NULL
);

-- 工具使用日志表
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

-- ==============================================
-- 2. 创建索引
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
CREATE INDEX IF NOT EXISTS idx_tools_name ON tools(name);
CREATE INDEX IF NOT EXISTS idx_tools_active ON tools(is_active);
CREATE INDEX IF NOT EXISTS idx_tools_connection_status ON tools(connection_status);
CREATE INDEX IF NOT EXISTS idx_tools_config ON tools USING GIN (config);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_user ON tool_usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_tool ON tool_usage_logs(tool_id);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_created_at ON tool_usage_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tool_usage_logs_status ON tool_usage_logs(status);

-- ==============================================
-- 3. 初始化数据
-- ==============================================

-- 初始化部门数据（包含管理员部门）
INSERT INTO departments (code, name, category, display_order) VALUES
('0', '管理员', 'admin', 0),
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

-- 创建管理员用户
-- 用户名: admin, 密码: Password01
INSERT INTO users (id, username, password_hash, department_id, display_name, is_active)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'admin',
    '$2a$10$9ocXySsvwCfLxqeLhKZ0W.VgV9A8Uf3B5syMQcZLhsBjNKeT9z.Kq',
    1,
    '系统管理员',
    true
)
ON CONFLICT (username) DO UPDATE SET
    password_hash = EXCLUDED.password_hash,
    display_name = EXCLUDED.display_name,
    is_active = EXCLUDED.is_active;

-- 给管理员分配 admin 角色
INSERT INTO user_roles (user_id, role)
VALUES ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;

-- 初始化一级助手数据
INSERT INTO primary_assistants (id, name, description, display_order, created_at, updated_at, is_active) VALUES
('1f8da219-b28c-422f-82d4-204229c8b368', '通用智能助手', NULL, 1, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('44699489-abf1-430f-9d68-60c4168317e3', '个性化智能助手', NULL, 2, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('35238b11-71c6-4e55-a0ef-36a68d863bbe', '设计管理智能助手', NULL, 3, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('09e1cea7-f9ce-4f7c-8b0d-70eebfdad940', '档案信息智能助手', NULL, 4, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('9606f7d4-2b58-4e94-a323-ed133581ed01', '综合办智能助手', NULL, 5, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('c9a289f5-b6a7-4084-87f9-000e154ea213', '党群工作智能助手', NULL, 6, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('e8edcc2c-4027-4815-9217-f6976ede7a02', '人力资源智能助手', NULL, 7, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('6a400a22-5272-4ba3-a49a-13e20709ac3e', '财务智能助手', NULL, 8, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('b30d34cd-6dfb-4276-b621-0041bff50f35', '技术质量智能助手', NULL, 9, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('d0b1cf5d-9cf0-4b7d-9b8a-644d805cadd5', '纪检监督智能助手', NULL, 10, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('432666cf-52c3-49b7-be1d-7e71ab7c462f', '核电工艺智能助手', NULL, 11, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('04a81088-f8b9-47eb-9b77-5bfc38dadf2a', '电气自动化智能助手', NULL, 12, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('f79aafb1-c04d-43e8-975d-8b96edd2e1e9', '建筑结构智能助手', NULL, 13, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('4ccb06db-4919-466a-87b2-9035d31426d4', '电力工程智能助手', NULL, 14, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('f687a3eb-ff6f-4592-985b-e87d9960ed63', '核工程智能助手', NULL, 15, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true),
('55ad4111-ab38-4e59-910c-50c6d39214c9', '工程经济智能助手', NULL, 16, '2025-12-10 16:14:34.857912', '2025-12-10 16:14:34.857912', true)
ON CONFLICT (id) DO NOTHING;

-- 初始化二级助手数据
INSERT INTO secondary_assistants (id, primary_assistant_id, name, url, display_order, created_at, updated_at, is_active, platform, api_url, api_key, user_identifier, last_sync_time, sync_status, sync_error, conversation_id, mode, description)
VALUES
('b245358c-5e68-43e0-b698-316f5c50d878', '1f8da219-b28c-422f-82d4-204229c8b368', '通用助手测试', 'https://udify.app/chat/mUEgI21AeNQ1kCOg', 1, '2025-12-12 17:20:34.705171', '2025-12-18 09:08:56.911429', true, 'dify', 'https://api.dify.ai/v1', '6BXcsS1O7mz9UNS75TQC8c03OtQeWXcu5v59t9nM6pDBpLG1UEQs6Ob3HqufUWvt6WhygnAYMpk=', 'abc-123', '2025-12-18 10:18:33.620698', 'success', NULL, '', 'chat', NULL),
('620b579c-badc-41f7-b394-d60595bf4437', '1f8da219-b28c-422f-82d4-204229c8b368', 'Dify助手', 'https://udify.app/chat/IeSZZIhMs4KnjDkG', 0, '2025-12-11 11:38:19.917602', '2025-12-18 10:31:35.13418', true, 'dify', 'https://api.dify.ai/v1', 'IMCtI+basXy3BC0PH2NuPOeksI09CJNmuHHQzkV9JV1yDwJd8r1zon1W2dUi5zFgLXDyArU75dQ=', 'abc-123', '2025-12-18 10:27:26.022919', 'success', NULL, '', 'chat', NULL),
('2c3002e0-ce49-496a-bf6a-57f99814d4dc', '44699489-abf1-430f-9d68-60c4168317e3', '文件上传', 'https://udify.app/chat/RrzlP4nAGl5I7uog', 1, '2025-12-17 15:00:04.999222', '2025-12-18 10:32:05.982885', true, 'dify', 'https://api.dify.ai/v1', 'iCqxYuK5VyrlnaJM81M/RioXWauzDsMvIgCxoCTRA8TxemYHZWGzwVBbFwokOluQr3HVMNGvJXE=', 'abc-123', '2025-12-18 10:31:54.19836', 'success', NULL, '', 'chat', NULL)
ON CONFLICT (id) DO NOTHING;

-- 初始化 MarkItDown 工具配置
INSERT INTO tools (name, display_name, api_url, is_active, config, created_at, updated_at)
VALUES (
    'markitdown',
    'MarkItDown 文件转换',
    'http://markitdown_service:8000',
    true,
    '{"use_local": false, "api_url": "http://markitdown_service:8000", "timeout": 60, "max_concurrent": 5, "supported_formats": ["pdf", "docx", "doc", "pptx", "ppt", "xlsx", "xls", "txt", "md", "csv", "json", "xml", "html", "epub", "msg", "zip", "png", "jpg", "jpeg", "gif", "svg", "webp", "mp3", "wav", "m4a"]}'::jsonb,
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
