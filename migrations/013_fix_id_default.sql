-- 修复 conversation_logs 表的 id 列，添加默认值
-- 首先删除现有的主键约束
ALTER TABLE conversation_logs DROP CONSTRAINT IF EXISTS conversation_logs_pkey;

-- 修改 id 列，添加默认值
ALTER TABLE conversation_logs ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- 重新创建主键约束
ALTER TABLE conversation_logs ADD PRIMARY KEY (id);

-- 为已有的记录（id为null的）生成UUID
UPDATE conversation_logs SET id = gen_random_uuid() WHERE id IS NULL;
