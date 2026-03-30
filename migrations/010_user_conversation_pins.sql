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

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_user ON user_conversation_pins(user_id);
CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_conversation ON user_conversation_pins(conversation_id);
CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_assistant ON user_conversation_pins(assistant_id);
CREATE INDEX IF NOT EXISTS idx_user_conversation_pins_pinned ON user_conversation_pins(is_pinned);