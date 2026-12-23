-- 为二级助手表添加功能描述字段
ALTER TABLE secondary_assistants ADD COLUMN IF NOT EXISTS description TEXT;
