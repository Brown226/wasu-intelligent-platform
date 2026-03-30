-- ==============================================
-- 初始化数据脚本
-- 智能化平台 - 默认数据
-- ==============================================

-- 初始化20个部门数据
INSERT INTO departments (code, name, category, display_order) VALUES
('①', '分公司领导', 'leadership', 1),
('②', '分公司副总工程师', 'leadership', 2),
('③', '专家委员会', 'leadership', 3),
('④', '综合办公室', 'functional', 4),
('⑤', '设计管理部', 'leadership', 5),
('⑥', '技术质量部', 'functional', 6),
('⑦', '人力资源部', 'functional', 7),
('⑧', '财务部', 'functional', 8),
('⑨', '党群工作部', 'functional', 9),
('⑩', '纪检监督部', 'functional', 10),
('⑪', '档案信息中心', 'functional', 11),
('⑫', '核电工艺所', 'production', 12),
('⑬', '电气自动化所', 'production', 13),
('⑭', '建筑结构所', 'production', 14),
('⑮', '电力工程研究设计所', 'production', 15),
('⑯', '核工程研究设计所', 'production', 16),
('⑰', '工程经济所', 'production', 17),
('⑱', '工程部', 'production', 18),
('⑲', '出图文印', 'functional', 19),
('⑳', '其他', 'functional', 20)
ON CONFLICT (code) DO NOTHING;

-- 创建默认管理员账号
-- 用户名: admin
-- 密码: admin123
DO $$
DECLARE
    admin_dept_id INTEGER;
    admin_user_id UUID;
BEGIN
    -- 获取管理部门ID（分公司领导）
    SELECT id INTO admin_dept_id FROM departments WHERE code = '①';
    
    -- 如果没有找到，使用第一个部门
    IF admin_dept_id IS NULL THEN
        SELECT id INTO admin_dept_id FROM departments ORDER BY id LIMIT 1;
    END IF;
    
    -- 检查是否已存在 admin 用户
    IF NOT EXISTS (SELECT 1 FROM users WHERE username = 'admin') THEN
        -- 创建管理员用户
        INSERT INTO users (
            username,
            password_hash,
            department_id,
            display_name,
            is_active
        ) VALUES (
            'admin',
            '$2a$10$92z7aumtIGggDHQjH8ql/OYGI5u6AOOMnEUzdQ0KddQt5.QT1DPjy', -- admin123
            admin_dept_id,
            '系统管理员',
            TRUE
        )
        RETURNING id INTO admin_user_id;
        
        -- 赋予管理员角色
        INSERT INTO user_roles (user_id, role)
        VALUES (admin_user_id, 'admin');
        
        RAISE NOTICE '默认管理员账号已创建: admin / admin123';
    ELSE
        RAISE NOTICE '管理员账号已存在，跳过初始化';
    END IF;
END $$;

-- 插入 MarkItDown 工具配置
INSERT INTO tools (name, display_name, api_url, description, is_active, config, created_at, updated_at)
VALUES (
  'markitdown',
  'MarkItDown 文件转换',
  'http://localhost:8000',
  '将各种格式的文档转换为Markdown格式',
  true,
  '{
    "use_local": true,
    "python_path": "/usr/bin/python3",
    "venv_path": "/opt/venv",
    "api_url": "http://localhost:8000",
    "timeout": 60,
    "max_concurrent": 5,
    "supported_formats": ["pdf", "docx", "doc", "pptx", "ppt", "xlsx", "xls", "txt", "md", "csv", "json", "xml", "html", "epub", "msg", "zip", "png", "jpg", "jpeg", "gif", "svg", "webp", "mp3", "wav", "m4a"]
  }'::jsonb,
  NOW(),
  NOW()
)
ON CONFLICT (name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  config = EXCLUDED.config,
  updated_at = NOW();
