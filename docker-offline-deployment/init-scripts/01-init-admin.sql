-- ==============================================
-- 初始化管理员账号
-- 在 PostgreSQL 首次启动时自动执行
-- 说明：此脚本仅在数据库首次初始化时运行
--       如果已存在管理员账号，则跳过
-- ==============================================

-- 检查是否已存在管理员账号，如果不存在则创建
DO $$
BEGIN
    -- 检查 users 表是否存在
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
        -- 检查是否已有管理员账号
        IF NOT EXISTS (SELECT 1 FROM users WHERE role = 'admin' OR username = 'admin') THEN
            -- 创建默认管理员账号
            -- 用户名: admin
            -- 密码: admin123
            -- 密码使用 bcrypt 加密（10轮salt）
            INSERT INTO users (
                username,
                email,
                password,
                role,
                department_id,
                status,
                created_at,
                updated_at
            ) VALUES (
                'admin',
                'admin@cnpe.cc',
                '$2a$10$92z7aumtIGggDHQjH8ql/OYGI5u6AOOMnEUzdQ0KddQt5.QT1DPjy',
                'admin',
                1,
                'active',
                NOW(),
                NOW()
            );
            
            RAISE NOTICE '默认管理员账号已创建: admin / admin123';
        ELSE
            RAISE NOTICE '管理员账号已存在，跳过初始化';
        END IF;
    ELSE
        RAISE NOTICE 'users 表不存在，跳过管理员初始化（后端可能尚未启动）';
    END IF;
END $$;
