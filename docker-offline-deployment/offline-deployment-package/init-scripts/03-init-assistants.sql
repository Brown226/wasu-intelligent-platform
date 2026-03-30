-- ==============================================
-- 初始化助手数据
-- 智能化平台 - 助手配置数据
-- ==============================================

-- 导入主要助手数据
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

-- 导入次要助手数据（包含所有字段）
INSERT INTO secondary_assistants (id, primary_assistant_id, name, description, url, display_order, created_at, updated_at, is_active, platform, api_url, api_key, user_identifier, last_sync_time, sync_status, sync_error, conversation_id, mode) VALUES 
('b245358c-5e68-43e0-b698-316f5c50d878', '1f8da219-b28c-422f-82d4-204229c8b368', '通用助手测试', NULL, 'https://udify.app/chat/mUEgI21AeNQ1kCOg', 1, '2025-12-12 17:20:34.705171', '2025-12-18 09:08:56.911429', true, 'dify', 'https://api.dify.ai/v1', '6BXcsS1O7mz9UNS75TQC8c03OtQeWXcu5v59t9nM6pDBpLG1UEQs6Ob3HqufUWvt6WhygnAYMpk=', 'abc-123', '2025-12-18 10:18:33.620698', 'success', NULL, '', 'chat'),
('620b579c-badc-41f7-b394-d60595bf4437', '1f8da219-b28c-422f-82d4-204229c8b368', 'Dify助手', NULL, 'https://udify.app/chat/IeSZZIhMs4KnjDkG', 0, '2025-12-11 11:38:19.917602', '2025-12-18 10:31:35.13418', true, 'dify', 'https://api.dify.ai/v1', 'IMCtI+basXy3BC0PH2NuPOeksI09CJNmuHHQzkV9JV1yDwJd8r1zon1W2dUi5zFgLXDyArU75dQ=', 'abc-123', '2025-12-18 10:27:26.022919', 'success', NULL, '', 'chat'),
('2c3002e0-ce49-496a-bf6a-57f99814d4dc', '44699489-abf1-430f-9d68-60c4168317e3', '文件上传', NULL, 'https://udify.app/chat/RrzlP4nAGl5I7uog', 1, '2025-12-17 15:00:04.999222', '2025-12-18 10:32:05.982885', true, 'dify', 'https://api.dify.ai/v1', 'iCqxYuK5VyrlnaJM81M/RioXWauzDsMvIgCxoCTRA8TxemYHZWGzwVBbFwokOluQr3HVMNGvJXE=', 'abc-123', '2025-12-18 10:31:54.19836', 'success', NULL, '', 'chat'),
('383138a6-cd48-4f84-a7ad-00d321ffe2b0', '44699489-abf1-430f-9d68-60c4168317e3', 'maxkb', NULL, 'http://localhost:8080/chat/9705c329daeba65e', 2, '2025-12-14 18:06:07.39579', '2025-12-18 13:54:56.288797', true, 'maxkb', 'http://localhost:8080/chat/api/019b17d3-7867-71c3-be9f-50323183279c', '4yV/VFGhg0zpGAZyvu/KNo5xTKGX0+zfqNX82QDn4xjqngpOzmlIbq9/CnPJqmuIgS/vVb8UaVypyL+w591p80qrGrOlc6YQ', '111', '2025-12-18 13:54:59.632291', 'success', NULL, '', 'chat'),
('0bb6c01b-3472-44f9-bc7d-226c462ff4b9', '35238b11-71c6-4e55-a0ef-36a68d863bbe', 'ceshi1hi', NULL, 'http://localhost:8000/docs#/', 0, '2025-12-25 14:57:25.617358', '2025-12-25 14:57:25.617358', true, '', '', NULL, '2659a8c4-df88-41d0-b638-caa74e1aecd9', NULL, 'idle', NULL, '', 'embed'),
('43a75f88-d066-494c-89fe-fc45998ad935', '09e1cea7-f9ce-4f7c-8b0d-70eebfdad940', '慕课网', NULL, 'https://www.icourse163.org/', 0, '2025-12-25 14:58:16.723712', '2025-12-25 14:58:16.723712', true, '', '', NULL, '2659a8c4-df88-41d0-b638-caa74e1aecd9', NULL, 'idle', NULL, '', 'embed'),
('066bf410-6131-4958-8430-176eb983bfe0', '09e1cea7-f9ce-4f7c-8b0d-70eebfdad940', '册的', '而危及覅送i获得丰厚', 'https://www.icourse163.org/', 0, '2025-12-25 15:01:15.755591', '2025-12-25 15:59:12.667372', true, '', '', NULL, '2659a8c4-df88-41d0-b638-caa74e1aecd9', NULL, 'idle', NULL, '', 'embed'),
('52984e9e-13c6-4862-957a-aa90f47d3474', '35238b11-71c6-4e55-a0ef-36a68d863bbe', '2424', 'dgsdsdbsdgsd咋撒撒发生飞洒发', 'http://localhost:5175/admin/secondary', 0, '2025-12-25 14:54:26.598497', '2025-12-25 16:11:05.588216', true, '', '', NULL, '2659a8c4-df88-41d0-b638-caa74e1aecd9', NULL, 'idle', NULL, '', 'embed')
ON CONFLICT (id) DO NOTHING;

-- 初始化部门权限配置（为所有部门配置所有一级助手）
-- 管理员部门（分公司领导）使用 is_custom = true，其他部门使用 is_custom = false
DO $$
DECLARE
    dept_record RECORD;
    assistant_record RECORD;
    admin_dept_id INTEGER;
BEGIN
    -- 获取管理员部门ID（分公司领导）
    SELECT id INTO admin_dept_id FROM departments WHERE code = '①';
    
    -- 为所有部门配置所有一级助手权限
    FOR dept_record IN SELECT id FROM departments LOOP
        FOR assistant_record IN SELECT id FROM primary_assistants LOOP
            -- 管理员部门使用 is_custom = true，其他部门使用 is_custom = false
            INSERT INTO department_permissions (department_id, primary_assistant_id, is_custom, created_at)
            VALUES (dept_record.id, assistant_record.id, (dept_record.id = admin_dept_id), NOW())
            ON CONFLICT (department_id, primary_assistant_id) 
            DO UPDATE SET is_custom = (dept_record.id = admin_dept_id), created_at = NOW();
        END LOOP;
    END LOOP;
    
    RAISE NOTICE '部门权限配置已初始化（共 % 个部门，每个部门 % 个助手权限）', 
        (SELECT COUNT(*) FROM departments), 
        (SELECT COUNT(*) FROM primary_assistants);
END $$;
