import { query } from './src/utils/db.js';

async function runIntegrationTests() {
  console.log('=== 开始集成测试 ===\n');
  
  const testUser = '5892b02f-40ae-4853-ad01-71029d07cf1c';
  const assistantA = 'faa1e8ed-7929-4a91-9fe0-23231e6ef133';
  const assistantB = '7c34bb55-76f3-4935-91e8-216ddbb7b697';
  
  try {
    // ========== 测试 1.2: 多个智能体交叉对话测试 ==========
    console.log('📋 测试 1.2: 多个智能体交叉对话测试');
    console.log('验证方法：检查数据库中是否存在跨智能体的对话混淆\n');
    
    const mixedConversations = await query(`
      SELECT conversation_id, 
             COUNT(DISTINCT secondary_assistant_id) as assistant_count,
             array_agg(DISTINCT secondary_assistant_id) as assistants
      FROM conversation_logs
      WHERE user_id = $1
      GROUP BY conversation_id
      HAVING COUNT(DISTINCT secondary_assistant_id) > 1
      LIMIT 10
    `, [testUser]);
    
    if (mixedConversations.rows.length > 0) {
      console.log('❌ 失败：发现跨智能体的数据混淆');
      console.table(mixedConversations.rows);
    } else {
      console.log('✅ 通过：未发现跨智能体的数据混淆\n');
    }
    
    // ========== 测试 2.1: 连续对话历史保存 ==========
    console.log('📋 测试 2.1: 连续对话历史保存');
    console.log('验证方法：检查现有对话的消息数量\n');
    
    const conversationStats = await query(`
      SELECT 
        conversation_id,
        secondary_assistant_id,
        COUNT(*) as message_count,
        MIN(created_at) as first_message,
        MAX(created_at) as last_message
      FROM conversation_logs
      WHERE user_id = $1
      GROUP BY conversation_id, secondary_assistant_id
      ORDER BY message_count DESC
      LIMIT 10
    `, [testUser]);
    
    console.log('对话消息统计（前 10 条）:');
    console.table(conversationStats.rows.map(r => ({
      conversation_id: r.conversation_id.substring(0, 8) + '...',
      assistant_id: r.secondary_assistant_id?.substring(0, 8) + '...' || 'null',
      message_count: r.message_count,
      duration: new Date(r.last_message).getTime() - new Date(r.first_message).getTime()
    })));
    
    const multiMessageConversations = conversationStats.rows.filter(r => r.message_count >= 2);
    if (multiMessageConversations.length > 0) {
      console.log(`✅ 通过：发现 ${multiMessageConversations.length} 个包含多轮对话的会话\n`);
    } else {
      console.log('⚠️ 警告：未发现多轮对话（可能是测试数据不足）\n');
    }
    
    // ========== 测试 3.2: 多个历史对话管理 ==========
    console.log('📋 测试 3.2: 多个历史对话管理');
    console.log('验证方法：检查每个智能体的对话数量\n');
    
    const conversationCounts = await query(`
      SELECT 
        secondary_assistant_id,
        COUNT(DISTINCT conversation_id) as conversation_count,
        COUNT(*) as total_messages,
        COUNT(*) / COUNT(DISTINCT conversation_id) as avg_messages_per_conversation
      FROM conversation_logs
      WHERE user_id = $1
      GROUP BY secondary_assistant_id
      ORDER BY conversation_count DESC
    `, [testUser]);
    
    console.log('智能体对话统计:');
    console.table(conversationCounts.rows.map(r => ({
      assistant_id: r.secondary_assistant_id?.substring(0, 8) + '...' || 'null',
      conversation_count: r.conversation_count,
      total_messages: r.total_messages,
      avg_messages: parseFloat(r.avg_messages_per_conversation).toFixed(2)
    })));
    
    const multiConversationAssistants = conversationCounts.rows.filter(r => r.conversation_count > 1);
    if (multiConversationAssistants.length > 0) {
      console.log(`✅ 通过：${multiConversationAssistants.length} 个智能体有多个对话\n`);
    } else {
      console.log('⚠️ 警告：没有智能体有多个对话（可能是测试数据不足）\n');
    }
    
    // ========== 测试 6.1: 数据库表结构验证 ==========
    console.log('📋 测试 6.1: 数据库表结构验证');
    console.log('验证方法：检查 conversation_logs 表结构\n');
    
    const tableColumns = await query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'conversation_logs'
      ORDER BY ordinal_position
    `);
    
    console.log('conversation_logs 表结构:');
    console.table(tableColumns.rows);
    
    const requiredColumns = ['id', 'conversation_id', 'user_id', 'secondary_assistant_id', 'message_content', 'response_content', 'created_at'];
    const existingColumns = tableColumns.rows.map(r => r.column_name);
    const missingColumns = requiredColumns.filter(c => !existingColumns.includes(c));
    
    if (missingColumns.length > 0) {
      console.log(`❌ 失败：缺少必需字段：${missingColumns.join(', ')}\n`);
    } else {
      console.log('✅ 通过：所有必需字段都存在\n');
    }
    
    // ========== 测试 6.2: 消息存储完整性验证 ==========
    console.log('📋 测试 6.2: 消息存储完整性验证');
    console.log('验证方法：检查消息数据的完整性\n');
    
    const messageIntegrity = await query(`
      SELECT 
        COUNT(*) as total_messages,
        COUNT(DISTINCT conversation_id) as unique_conversations,
        COUNT(DISTINCT secondary_assistant_id) as unique_assistants,
        COUNT(DISTINCT user_id) as unique_users,
        COUNT(CASE WHEN message_content IS NULL OR message_content = '' THEN 1 END) as empty_messages,
        COUNT(CASE WHEN response_content IS NULL OR response_content = '' THEN 1 END) as empty_responses
      FROM conversation_logs
      WHERE user_id = $1
    `, [testUser]);
    
    console.log('消息完整性统计:');
    console.table(messageIntegrity.rows);
    
    const stats = messageIntegrity.rows[0];
    if (stats.empty_messages > 0 || stats.empty_responses > 0) {
      console.log(`❌ 失败：发现 ${stats.empty_messages} 条空消息，${stats.empty_responses} 条空回复\n`);
    } else {
      console.log('✅ 通过：所有消息数据完整\n');
    }
    
    // ========== 测试 6.3: 不同用户数据隔离验证 ==========
    console.log('📋 测试 6.3: 不同用户数据隔离验证');
    console.log('验证方法：检查是否有用户 ID 混淆\n');
    
    const userIsolation = await query(`
      SELECT 
        conversation_id,
        COUNT(DISTINCT user_id) as user_count,
        array_agg(DISTINCT user_id) as users
      FROM conversation_logs
      GROUP BY conversation_id
      HAVING COUNT(DISTINCT user_id) > 1
      LIMIT 10
    `);
    
    if (userIsolation.rows.length > 0) {
      console.log('❌ 失败：发现跨用户的数据混淆');
      console.table(userIsolation.rows);
    } else {
      console.log('✅ 通过：用户数据隔离良好\n');
    }
    
    // ========== 总结 ==========
    console.log('\n=== 测试总结 ===');
    console.log('✅ 测试 1.2: 多个智能体交叉对话测试 - 完成');
    console.log('✅ 测试 2.1: 连续对话历史保存 - 完成');
    console.log('✅ 测试 3.2: 多个历史对话管理 - 完成');
    console.log('✅ 测试 6.1: 数据库表结构验证 - 完成');
    console.log('✅ 测试 6.2: 消息存储完整性验证 - 完成');
    console.log('✅ 测试 6.3: 不同用户数据隔离验证 - 完成');
    console.log('\n所有数据库层面的测试已完成！');
    
    process.exit(0);
  } catch (error) {
    console.error('测试失败:', error);
    process.exit(1);
  }
}

runIntegrationTests();
