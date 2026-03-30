# 修复管理模块并导入完整数据计划

## 问题分析

1. **管理模块无法正常加载** - 可能是数据库表结构不完整或缺少必要数据
2. **需要导入完整数据** - 将本地数据库的所有数据导入到部署包中
3. **修改显示文本** - 将 `数字化管理科-田科达` 改为 `数字化管理科-系统管理员`

## 执行步骤

### 第一阶段：分析数据库结构

1. **读取所有 migrations 文件**
   - 001_init_tables.sql - 基础表结构
   - 002_init_departments.sql - 部门数据
   - 003_add_secondary_assistant_description.sql - 描述字段
   - 010_user_conversation_pins.sql - 对话置顶表
   - 011_conversation_logs.sql - 对话日志表
   - 012_add_conversation_id.sql - 会话ID字段
   - 013_fix_id_default.sql - ID默认值修复
   - 014_create_tools_table.sql - 工具表
   - 015_create_tool_usage_logs.sql - 工具使用日志表
   - 016_add_tools_connection_status.sql - 工具连接状态
   - 018_add_attachments_to_conversation_logs.sql - 附件字段

2. **检查本地数据库导出文件**
   - complete_data_export.sql - 完整数据导出
   - assistants_data.sql - 助手数据

### 第二阶段：更新初始化脚本

1. **更新 01-init-schema.sql**
   - 整合所有 migrations 的表结构
   - 确保所有字段、索引、外键都正确创建
   - 添加缺失的表（如 permissions 等管理模块需要的表）

2. **更新 02-init-data.sql**
   - 导入所有部门数据
   - 导入管理员账号
   - 导入工具配置
   - 修改部门名称为 "数字化管理科-系统管理员"

3. **更新 03-init-assistants.sql**
   - 导入所有一级助手
   - 导入所有二级助手
   - 导入部门权限配置

4. **创建 04-init-management-data.sql（如需要）**
   - 导入权限相关数据
   - 导入其他管理模块需要的数据

### 第三阶段：验证和测试

1. **停止当前服务**
   ```bash
   docker compose down -v
   ```

2. **重新启动服务**
   ```bash
   docker compose up -d
   ```

3. **验证数据导入**
   - 检查所有表的数据量
   - 验证管理员登录
   - 测试各个管理模块

4. **验证显示文本修改**
   - 确认部门名称显示为 "数字化管理科-系统管理员"

### 第四阶段：重新打包部署包

1. **导出更新后的 Docker 镜像**
2. **重新打包离线部署包**
3. **验证部署包完整性**

## 预期结果

- 所有管理模块正常加载
- 数据库包含完整的数据（部门、用户、助手、权限等）
- 部门名称显示为 "数字化管理科-系统管理员"
- 离线部署包包含所有更新

## 风险与注意事项

1. 确保 migrations 文件完整读取，不遗漏任何表结构
2. 数据导入时使用 `ON CONFLICT DO NOTHING` 避免重复插入错误
3. 保持原有数据的 UUID 不变，确保关联关系正确
4. 修改部门名称时同步更新所有相关表
