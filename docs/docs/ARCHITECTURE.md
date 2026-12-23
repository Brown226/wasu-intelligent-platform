# 华数智能应用管理平台 - 架构文档

> **文档版本**: v1.0
> **创建日期**: 2026-01-15
> **文档说明**: 本文档记录了项目的整体架构、技术栈、核心模块和集成方案，用于后续功能修改时的参考和对比。

---

## 目录

1. [项目概览](#项目概览)
2. [技术栈](#技术栈)
3. [系统架构](#系统架构)
4. [核心模块](#核心模块)
5. [数据库设计](#数据库设计)
6. [API集成方案](#api集成方案)
7. [部署架构](#部署架构)
8. [数据流向](#数据流向)
9. [权限系统](#权限系统)
10. [开发配置](#开发配置)

---

## 项目概览

### 项目简介
华数智能应用管理平台是一个集中化的智能应用管理系统，旨在解决Dify、MaxKB、Ragflow、SQLBot等智能体应用分布散乱、无法集中管控的问题。

### 核心价值
- **统一管理**: 集中管理多个智能应用平台
- **权限控制**: 基于部门的精细化权限管理
- **数据监控**: 实时记录和分析用户使用数据
- **便捷访问**: 单一平台访问所有智能助手

### 适用场景
- 企业内部AI应用统一管理
- 跨部门智能助手权限控制
- AI使用情况统计与分析
- 文件文档智能处理

---

## 技术栈

### 前端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| React | 18 | UI框架 |
| TypeScript | 5 | 类型系统 |
| Vite | 5 | 构建工具 |
| Tailwind CSS | 3 | 样式框架 |
| Redux Toolkit | 2 | 状态管理 |
| Axios | 1 | HTTP客户端 |
| React Router | 6 | 路由管理 |
| ECharts | 5 | 数据可视化 |
| Highlight.js | 11 | 代码高亮 |

### 后端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | 18+ | 运行时环境 |
| Express | 4 | Web框架 |
| TypeScript | 5 | 类型系统 |
| PostgreSQL | 15 | 主数据库 |
| Redis | 7 | 缓存和会话 |
| JWT |  | 身份认证 |
| ECharts |  | 数据可视化 |
| Multer |  | 文件上传 |

### 依赖服务
| 服务 | 用途 | 是否必需 |
|------|------|----------|
| PostgreSQL | 数据持久化 | ✅ 必需 |
| Redis | 缓存/会话管理 | ✅ 必需 |
| Dify | AI对话平台 | ⚠️ 可选 |
| MaxKB | 知识库问答 | ⚠️ 可选 |
| RagFlow | RAG问答平台 | ⚠️ 可选 |
| MarkItDown | 文档转换 | ⚠️ 可选 |

---

## 系统架构

### 整体架构图
```
┌─────────────────────────────────────────────────────────────────┐
│                         前端层 (React + TypeScript)               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │   登录页面    │  │   管理面板    │  │   主界面 (对话窗口)   │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│                       API 网关层 (Express)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  认证路由     │  │  管理路由     │  │   聊天路由          │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│                       业务逻辑层 (Controllers & Services)         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  用户服务     │  │  权限服务     │  │   AI集成服务         │   │
│  │  └ Docker     │  │  └ Docker     │  │  └ Dify/MaxKB/RagFlow │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│                       数据访问层 (Repositories)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │   ORM (SQL)   │  │   缓存访问     │  │   文件存储          │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│                       数据存储层                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  PostgreSQL   │  │    Redis     │  │  文件系统/S3         │   │
│  │  (主数据库)   │  │  (缓存)      │  │  对话记录存储        │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### 模块依赖关系
```
┌─────────────────────────────────────────────────────────────────┐
│                        基础设施层                                  │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │   数据库层     │  │   缓存层      │  │   认证层            │   │
│  │  PostgreSQL   │  │    Redis     │  │    JWT              │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
│         ^                  ^                    ^                │
├─────────┼──────────────────┼────────────────────┼────────────────┤
│         │                  │                    │                │
│  ┌──────▼──────────────────▼────────────────────▼────────────┐   │
│  │                    业务服务层                              │   │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌────────────┐   │   │
│  │  │用户管理  │  │权限管理  │  │AI集成   │  │工具管理    │   │   │
│  │  └─────────┘  └─────────┘  └─────────┘  └────────────┘   │   │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌────────────┐   │   │
│  │  │日志管理  │  │数据分析  │  │文件处理  │  │对话记录    │   │   │
│  │  └─────────┘  └─────────┘  └─────────┘  └────────────┘   │   │
│  └───────────────────────────────────────────────────────────┘   │
│                              │                                    │
│                              ▼                                    │
│                    ┌──────────────────────────┐                  │
│                    │    AI平台集成层          │                  │
│                    │  ┌────────────────────┐ │                  │
│                    │  │   Dify Connector   │ │                  │
│                    │  └────────────────────┘ │                  │
│                    │  ┌────────────────────┐ │                  │
│                    │  │  MaxKB Connector   │ │                  │
│                    │  └────────────────────┘ │                  │
│                    │  ┌────────────────────┐ │                  │
│                    │  │  RagFlow Connector │ │                  │
│                    │  └────────────────────┘ │                  │
│                    │  ┌────────────────────┐ │                  │
│                    │  │ MarkItDown Service │ │                  │
│                    │  └────────────────────┘ │                  │
│                    └──────────────────────────┘                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 核心模块

### 1. 用户认证模块 (Authentication)

**文件位置**:
- 路由: `backend/src/routes/auth.routes.ts`
- 控制器: `backend/src/controllers/auth.controller.ts`
- 服务: `backend/src/services/auth.service.ts`

**功能点**:
- ✅ 用户注册 (账号、用户名、部门、密码)
- ✅ 用户登录 (JWT Token生成)
- ✅ 用户登出 (Token清理)
- ✅ 修改密码 (验证当前密码)
- ✅ 密码强度检测 (弱/中/强)

**关键逻辑**:
```typescript
// 注册流程
1. 验证账号格式 (3-50字符, 仅英文数字下划线)
2. 验证密码长度 (至少6位)
3. 检查部门有效性
4. 判断账号是否重复
5. 密码哈希处理 (bcrypt)
6. 创建用户记录
7. 分配默认用户角色
8. 返回JWT Token

// 登录流程
1. 验证账号是否存在
2. 验证密码是否正确 (bcrypt.compare)
3. 检查账户状态 (is_active)
4. 生成JWT Token (24小时有效期)
5. 记录登录日志 (IP、时间、UserAgent)
6. 返回Token和用户信息
```

**相关数据表**:
- `users`: 用户基本信息
- `user_roles`: 用户角色
- `departments`: 部门信息
- `login_logs`: 登录日志

---

### 2. 管理面板模块 (Admin Panel)

**文件位置**:
- 路由: `backend/src/routes/admin.routes.ts`
- 控制器: `backend/src/controllers/admin.controller.ts`

**功能子模块**:

#### 2.1 一级标签管理
- 增删改查一级标签
- 标签名称唯一性校验
- 显示顺序调整
- **相关表**: `primary_assistants`

#### 2.2 二级窗口管理
- 增删改查二级智能助手
- 两种嵌入方式:
  - **iframe嵌入**: 直接加载外部URL
  - **公共UI窗口**: 集成特定平台 (Dify/MaxKB/Ragflow/SQLBot)
- 平台API配置: API地址、API密钥、Chat ID
- 测试连接功能
- **相关表**: `secondary_assistants` (带API字段扩展)

#### 2.3 用户管理
- 用户列表查看
- 用户搜索 (账号/用户名)
- 密码重置 (重置为默认值)
- 账户启用/禁用
- 用户删除
- 批量操作 (批量删除、批量密码重置、批量禁用)
- **相关表**: `users`, `user_roles`, `departments`

#### 2.4 权限管理
- 部门权限矩阵管理
- 默认权限规则:
  - 领导层 (①④): 访问所有助手
  - 职能部门 (②③⑤-⑨⑰): 访问通用+个性化+职能部门助手
  - 生产所 (⑩-⑯): 访问通用+个性化+对应所助手
- 批量更新权限
- 重置为默认权限
- **相关表**: `department_permissions`

#### 2.5 登录日志
- 查看登录历史
- 按用户/时间/状态筛选
- 导出为CSV
- **相关表**: `login_logs`

#### 2.6 对话日志
- 查看用户与AI助手的对话内容
- 完整对话记录 (TXT格式存储)
- 按用户/助手/时间筛选
- 批量导出功能
- **相关表**: `chat_logs` (业务表)

#### 2.7 工具管理 (新增功能)
- 工具增删改查
- 测试连接功能
- 查看使用日志
- **相关表**: `tools` (v1.0新增)

```sql
-- 工具表结构
CREATE TABLE tools (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(100) UNIQUE,      -- 工具名称 (markitdown)
  display_name VARCHAR(100),     -- 显示名称 (MarkItDown)
  api_url VARCHAR(500),          -- API地址 (http://localhost:8000)
  description TEXT,              -- 描述
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

#### 2.8 数据分析
- **热力图分析**:
  - 按日/周/月统计助手调用情况
  - 展示助手使用分布
  - 趋势图显示调用次数变化
- **关键词分析**:
  - 词云图展示 (10/20/30/50个关键词)
  - TOP10关键词柱状图
  - 高频问题TOP10
- **数据来源**:
  - 二级助手调用日志
  - 用户提问内容 (文本分词)

---

### 3. 主界面模块 (Main Interface)

**文件位置**:
- 前端: `frontend/src/pages/MainDashboard.tsx`
- 组件: `frontend/src/components/`

**界面布局**:

#### 3.1 顶部导航栏
- Logo + 平台名称
- 提示信息组件
- 警示组件 (AI内容免责提示)
- 用户头像 + 操作菜单
  - 系统管理 (admin)
  - 修改信息
  - 退出登录

#### 3.2 左侧助手列表
- 一级标签折叠/展开
- 二级窗口列表
- 权限控制显示
- 按 display_order 排序

#### 3.3 右侧AI对话窗口

**界面分块**:
- 左侧: 任务栏 (新建对话、对话列表)
- 右侧: 对话区域 (历史消息、输入框、文件上传、发送按钮)

**功能特性**:

**流式输出**:
- 逐字显示AI回答
- 打字机效果
- 支持中途停止生成

**Markdown渲染**:
- 标题、列表、代码块
- 表格、链接、图片
- 代码语法高亮

**文件上传**:
- 支持格式:
  - 文档: TXT, MD, PDF, DOC, DOCX, XLS, XLSX, CSV
  - 图片: JPG, JPEG, PNG, GIF, WEBP, SVG
  - 音频: MP3, M4A, WAV, WEBM
  - 视频: MP4, MOV, MPEG, WEBM
- 单个文件限制: 50MB
- 同时上传限制: 3个文件

**对话管理**:
- 新建对话
- 重命名对话
- 删除对话
- 置顶对话 (保持在列表顶部)

**平台文件上传支持**:
| 平台 | 文件上传 | 说明 |
|------|----------|------|
| Dify | ✅ 支持 | 完整的文件上传功能 |
| MaxKB | ❌ 不支持 | 仅支持文本对话 |
| RagFlow | ❌ 不支持 | 仅支持文本对话 |
| SQLBot | ❌ 不支持 | 仅支持文本对话 |

**AI思考内容显示**:
- 自动识别AI回复中的思考过程
- 默认折叠显示
- 灰色背景与正式回复区分
- 显示思考时长 (秒)

**对话置顶功能**:
- 重要对话置顶
- 持久化保存置顶状态
- 支持多个对话同时置顶

---

### 4. AI集成模块 (AI Platform Integration)

**文件位置**:
- 路由: `backend/src/routes/chat.routes.ts`
- 控制器: `backend/src/controllers/chat.controller.ts`
- 连接器:
  - `backend/src/api_integrations/dify.js`
  - `backend/src/api_integrations/maxkb.js`
  - `backend/src/api_integrations/ragflow.js`

**统一接入模式**:

```typescript
// 连接器工厂模式
function getConnector(platform, cfg) {
  switch (platform) {
    case 'dify':
      return createDifyConnector(cfg);
    case 'maxkb':
      return createMaxkbConnector(cfg);
    case 'ragflow':
      return createRagflowConnector(cfg);
    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}
```

**对话流程**:
1. 用户选择AI助手
2. 系统读取助手API配置
3. 统一用户标识 (登录账号)
4. 选择对应的连接器
5. 发送对话/文件
6. 流式返回结果
7. 记录对话日志

**文件上传流程 (Dify)**:
```typescript
1. 接收前端文件
2. 调用POST /files/upload
3. 获取文件ID (file_id)
4. 随问题一起发送给Dify
5. Dify处理并返回内容
6. 完整对话保存到日志
```

#### 4.1 Dify集成

**API端点**:
- `POST /chat-messages`: 发送消息
- `POST /files/upload`: 上传文件
- `GET /conversations`: 获取对话列表

**配置要求**:
```javascript
{
  apiUrl: 'http://localhost:5001',  // Dify API地址
  apiKey: 'your-api-key',           // API密钥
  platform: 'dify'
}
```

**支持功能**:
- ✅ 流式对话
- ✅ 文件上传 (多种格式)
- ✅ 多模态理解
- ✅ 对话历史管理
- ✅ 用户标识统一

#### 4.2 MaxKB集成

**API端点**:
- `GET /api/application/profile`: 获取应用信息
- `GET /api/application/{profile_id}/chat/open`: 获取会话ID
- `POST /api/application/chat_message/{chat_id}`: 发送消息

**配置要求**:
```javascript
{
  apiUrl: 'http://localhost:8080',
  apiKey: 'your-api-key',
  platform: 'maxkb'
}
```

**功能说明**:
- ✅ 知识库问答
- ✅ 流式对话
- ✅ 对话历史管理
- ❌ 不支持文件上传
- ✅ 用户标识统一

**用户标识处理**:
```javascript
// MaxKB暂不支持用户标识参数
// 所有用户使用统一会话ID
const chatId = await getOrCreateSession(profileId, 'global_user');
```

#### 4.3 RagFlow集成

**API端点**:
- `POST /api/v1/chats/{chat_id}/completions`: 发送消息
- `GET /api/v1/chats/{chat_id}/sessions`: 获取会话列表
- `GET /api/v1/chats/{chat_id}/sessions/{session_id}/messages`: 获取消息列表
- `DELETE /api/v1/chats/{chat_id}/sessions/{session_id}`: 删除会话

**配置要求**:
```javascript
{
  apiUrl: 'http://localhost:9380',
  apiKey: 'your-api-key',
  chatId: 'your-chat-id',  // 需要预先创建
  platform: 'ragflow'
}
```

**功能说明**:
- ✅ RAG问答
- ✅ 流式对话
- ✅ 对话历史管理
- ✅ 会话列表查询
- ✅ 消息列表查询
- ✅ 删除对话
- ❌ 不支持文件上传
- ✅ 用户标识统一 (通过用户名)

#### 4.4 用户标识统一化

**实现方式**:
```typescript
// 前端获取当前登录用户
const username = currentUser.username;

// 后端传递给第三方平台
const connector = getConnector(platform, {
  apiUrl: config.apiUrl,
  apiKey: config.apiKey,
  userIdentifier: username  // 统一用户标识
});

// 数据隔离保障
// 不同用户的对话完全隔离，无法交叉访问
```

**安全性保障**:
- 用户标识由系统自动生成
- 不同用户数据严格隔离
- 防止数据交叉访问
- 审计日志完整记录

---

### 5. 对话记录模块 (Chat Logging)

**文件位置**:
- 控制器: `backend/src/controllers/chatLogs.controller.ts`
- 服务: `backend/src/services/chatLogs.service.ts`

**存储方式**:
- 文件格式: TXT
- 文件命名: 登录记录ID (UUID)
- 存储路径: 系统指定目录
- 内容格式:
```
[时间] 用户: 问题
[时间] AI: 回答
...
消息数量: X
```

**统一保存**:
- 支持跨平台对话记录 (Dify/MaxKB/Ragflow)
- 自动记录用户标识 (系统登录账户号)
- 确保不同用户数据隔离
- 支持查询和导出

**查询功能**:
- 按用户查询
- 按助手查询
- 按时间范围查询
- 支持分页显示

---

### 6. 文件处理模块 (File Processing)

**文件位置**:
- 控制器: `backend/src/controllers/file.controller.ts`
- 服务: `backend/src/services/file.service.ts`
- 上传中间件: `backend/src/middleware/upload.ts`

**MarkItDown 服务集成**:

**服务端点**: `http://markitdown:8000` (Docker) 或 `http://localhost:8000` (本地)

**转换流程**:
```typescript
// 1. 接收用户上传的文件
const file = req.file;

// 2. 调用MarkItDown服务转换
const response = await axios.post('http://localhost:8000/convert', {
  file: file.buffer,
  filename: file.originalname
});

// 3. 获取转换后的Markdown内容
const markdownContent = response.data.content;

// 4. 返回给前端展示或保存
res.json({
  success: true,
  content: markdownContent,
  filename: file.originalname
});
```

**支持格式**:
- Word文档 (DOC, DOCX)
- Excel表格 (XLS, XLSX)
- PDF
- 图片 (JPG, PNG)
- 音频 (MP3, WAV)
- 视频 (MP4)

**工具管理关联**:
- MarkItDown作为工具在系统中管理
- 可以启用/禁用
- 记录使用日志

---

### 7. 日志系统 (Logging System)

**文件位置**:
- 控制器: `backend/src/controllers/logs.controller.ts`
- 服务: `backend/src/services/logs.service.ts`

**登录日志**:
- 记录内容: 用户账号、用户名、IP地址、登录时间、UserAgent、登出时间
- 相关表: `login_logs`
- 查询过滤: 按用户、时间范围、登录状态
- 导出: CSV格式

**对话日志**:
- 记录内容: 用户账号、助手名称、对话时间、消息数量、完整对话
- 存储: TXT文件
- 查询过滤: 按用户、助手、时间范围
- 导出: 支持批量导出

**工具使用日志**:
- 记录内容: 工具ID、用户ID、文件名、文件大小、状态、错误信息、使用时间
- 相关表: `tool_usage_logs`
- 状态类型: success/failed/error

**数据可视化**:
- 基于ECharts
- 实时更新
- 支持交互查看

---

## 数据库设计

### 核心数据表

#### 1. 部门表 (departments)
```sql
CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,      -- 部门编码 (如: 01, 02)
    name VARCHAR(100) NOT NULL,            -- 部门名称
    category VARCHAR(20) NOT NULL,         -- 部门分类 (领导层/职能部门/生产所)
    display_order INTEGER,                 -- 显示顺序
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 2. 用户表 (users)
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,     -- 登录账号
    password_hash VARCHAR(255) NOT NULL,      -- 密码哈希 (bcrypt)
    department_id INTEGER NOT NULL REFERENCES departments(id),
    display_name VARCHAR(100),                -- 显示名称
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE            -- 账户状态
);
```

#### 3. 用户角色表 (user_roles)
```sql
CREATE TABLE user_roles (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'user',  -- user/admin
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, role)
);
```

#### 4. 一级助手表 (primary_assistants)
```sql
CREATE TABLE primary_assistants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,         -- 标签名称
    description TEXT,                          -- 描述
    display_order INTEGER DEFAULT 0,           -- 显示顺序
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);
```

#### 5. 二级助手表 (secondary_assistants)
```sql
CREATE TABLE secondary_assistants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    primary_assistant_id UUID NOT NULL REFERENCES primary_assistants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,                -- 窗口名称
    url TEXT NOT NULL,                         -- iframe URL 或 API基础URL
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,

    -- API配置扩展字段 (v006迁移文件添加)
    platform VARCHAR(50),                      -- 平台类型: dify/maxkb/ragflow/sqlbot
    api_url VARCHAR(255),                      -- API基础地址
    api_key TEXT,                              -- API密钥 (加密存储)
    user_identifier VARCHAR(100),              -- 用户标识
    last_sync_time TIMESTAMP,                  -- 最后同步时间
    sync_status VARCHAR(20) DEFAULT 'idle',    -- 同步状态: idle/syncing/error
    sync_error TEXT                            -- 同步错误信息

    -- 嵌入类型判断逻辑:
    -- - platform为空: iframe嵌入 (使用url字段)
    -- - platform非空: 公共UI窗口 (使用api_url + api_key)
);
```

#### 6. 部门权限表 (department_permissions)
```sql
CREATE TABLE department_permissions (
    id SERIAL PRIMARY KEY,
    department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    primary_assistant_id UUID NOT NULL REFERENCES primary_assistants(id) ON DELETE CASCADE,
    is_custom BOOLEAN DEFAULT FALSE,           -- 是否为自定义权限
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(department_id, primary_assistant_id)
);
```

#### 7. 登录日志表 (login_logs)
```sql
CREATE TABLE login_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    ip_address VARCHAR(45) NOT NULL,          -- IPv4/IPv6
    login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_agent TEXT,                          -- 浏览器信息
    logout_time TIMESTAMP                      -- 登出时间
);
```

#### 8. 工具表 (tools) - v1.0新增
```sql
CREATE TABLE tools (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,        -- 工具名称
    display_name VARCHAR(100) NOT NULL,       -- 显示名称
    api_url VARCHAR(500) NOT NULL,            -- API地址
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 9. 工具使用日志表 (tool_usage_logs) - v1.0新增
```sql
CREATE TABLE tool_usage_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tool_id VARCHAR(36) NOT NULL REFERENCES tools(id),
    user_id UUID NOT NULL REFERENCES users(id),
    filename VARCHAR(255),
    file_size BIGINT,
    status VARCHAR(20) NOT NULL,              -- success/failed/error
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 10. 对话日志表 (chat_logs) - 业务表
```sql
CREATE TABLE chat_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    username VARCHAR(50) NOT NULL,            -- 用户账号备份
    assistant_name VARCHAR(100) NOT NULL,     -- 助手名称
    platform VARCHAR(50),                     -- 平台类型
    conversation_id TEXT,                     -- 平台对话ID
    message_count INTEGER DEFAULT 0,
    log_file_path TEXT,                       -- TXT文件路径
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 索引设计

#### 已创建的索引:
```sql
-- users
idx_users_username (username)
idx_users_department (department_id)

-- user_roles
idx_user_roles_user (user_id)

-- secondary_assistants
idx_secondary_primary (primary_assistant_id)
idx_secondary_assistants_platform (platform)          -- v006新增
idx_secondary_assistants_sync_status (sync_status)    -- v006新增

-- department_permissions
idx_dept_perm_dept (department_id)
idx_dept_perm_assistant (primary_assistant_id)

-- login_logs
idx_login_logs_user (user_id)
idx_login_logs_time (login_time)

-- tools (v1.0新增)
idx_tools_name (name)
idx_tools_active (is_active)
```

### 数据关系图
```
┌─────────────┐        ┌─────────────┐
│             │        │             │
│  users      │◄──────┐│ departments │
│             │       │             │
└─────────────┘       └─────────────┘
       │                     │
       │                     │
       ▼                     ▼
┌─────────────┐       ┌─────────────┐
│ user_roles  │       │   users     │
└─────────────┘       └─────────────┘
       │                     │
       │                     │
       ▼                     ▼
┌───────────────────────────────────┐
│      department_permissions       │
│  (部门 ↔ 一级助手权限映射)          │
└───────────────────────────────────┘
       │
       ▼
┌─────────────┐        ┌─────────────┐
│  primary    │       │  secondary  │
│  assistants │◄─────│  assistants │
│             │      │             │
└─────────────┘      └─────────────┘
       │                   │
       │                   │
       ▼                   ▼
┌───────────────────────────────────┐
│      API集成配置 (平台字段)         │
│      (Dify/MaxKB/RagFlow)         │
└───────────────────────────────────┘
```

---

## API集成方案

### 1. 统一连接器模式

**设计模式**: 工厂模式 + 策略模式

```typescript
// 接口定义
interface AIConnector {
  sendMessage(message: string): Promise<StreamResponse>;
  uploadFile(file: Buffer, filename: string): Promise<FileResponse>;
  getConversationHistory(conversationId: string): Promise<History>;
  getOrCreateSession(userIdentifier: string): Promise<string>;
}

// 连接器工厂
function getConnector(platform: string, config: AIPlatformConfig): AIConnector {
  switch (platform) {
    case 'dify':
      return new DifyConnector(config);
    case 'maxkb':
      return new MaxKBConnector(config);
    case 'ragflow':
      return new RagFlowConnector(config);
    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}
```

### 2. 流式响应处理

**SSE (Server-Sent Events)** 实现:
```typescript
// 后端流式转发
export const streamAIResponse = async (req: Request, res: Response) => {
  // 设置SSE响应头
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const connector = getConnector(platform, config);
  const response = await connector.sendMessage(message);

  // 流式读取AI响应
  response.data.on('data', (chunk: Buffer) => {
    const content = chunk.toString();
    res.write(`data: ${JSON.stringify({ content })}\n\n`);
  });

  // 流式结束
  response.data.on('end', () => {
    res.write('data: [DONE]\n\n');
    res.end();
  });
};
```

**前端接收**:
```typescript
const eventSource = new EventSource(`/api/chat/stream?message=${message}`);

eventSource.onmessage = (event) => {
  if (event.data === '[DONE]') {
    eventSource.close();
    return;
  }
  const data = JSON.parse(event.data);
  setResponse(prev => prev + data.content);
};

eventSource.onerror = (error) => {
  console.error('SSE Error:', error);
  eventSource.close();
};
```

### 3. 文件上传流程

**Dify文件上传**:
```typescript
// 1. 用户上传文件
const formData = new FormData();
formData.append('file', file);

// 2. 后端转发到Dify
const difyResponse = await axios.post(`${config.apiUrl}/files/upload`, formData, {
  headers: {
    'Authorization': `Bearer ${config.apiKey}`,
    ...formData.getHeaders()
  }
});

const fileId = difyResponse.data.id;

// 3. 发送消息时携带file_id
const chatResponse = await axios.post(`${config.apiUrl}/chat-messages`, {
  inputs: {},
  query: message,
  files: [{ type: 'document', transfer_method: 'local_file', upload_file_id: fileId }],
  user: userIdentifier
}, {
  headers: { 'Authorization': `Bearer ${config.apiKey}` }
});

// 4. 流式返回聊天回答
return chatResponse.data;
```

**MaxKB/RagFlow**:
- 当前版本不支持文件上传
- 前端禁用文件上传按钮
- 仅支持文本对话交互

### 4. 会话管理

**用户标识统一**:
```typescript
// 系统登录用户账号作为唯一标识
const userIdentifier = req.user.username;  // 'zhangsan' 或 'admin'

// 传递给AI平台
const aiConfig = {
  apiUrl: secondaryAssistant.api_url,
  apiKey: secondaryAssistant.api_key,
  userIdentifier: userIdentifier  // 统一标识
};

// 数据隔离:
// 1. Dify: 使用 user 参数
// 2. MaxKB: 统一会话ID (全局)
// 3. RagFlow: 通过查询参数传递用户名
```

**MaxKB会话获取**:
```typescript
// MaxKB使用 profile_id + chat_id 模式
async function getMaxkbSession(apiUrl: string, apiKey: string, profileId: string) {
  // 1. 获取应用信息
  const profile = await axios.get(`${apiUrl}/api/application/${profileId}`);

  // 2. 打开新会话
  const session = await axios.get(
    `${apiUrl}/api/application/${profileId}/chat/open`
  );

  return session.data.chat_id;
}
```

**RagFlow会话管理**:
```typescript
// RagFlow使用 chat_id 作为聊天门户
// 用户通过查询会话列表获取 session_id
async function getRagflowSession(chatId: string, userIdentifier: string) {
  // 1. 获取会话列表
  const sessions = await axios.get(
    `${apiUrl}/api/v1/chats/${chatId}/sessions`
  );

  // 2. 查找或创建用户会话
  let session = sessions.data.data.find(
    (s: any) => s.name === userIdentifier
  );

  if (!session) {
    // 创建新会话
    session = await axios.post(
      `${apiUrl}/api/v1/chats/${chatId}/sessions`,
      { name: userIdentifier }
    );
  }

  return session.id;
}
```

### 5. 对话日志统一

**跨平台日志记录**:
```typescript
// 传输层拦截器
export const logChatMessage = async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.user.id;
  const username = req.user.username;
  const assistantName = req.body.assistantName;
  const platform = req.body.platform;

  // 发起AI请求
  const aiResponse = await sentMessageToAI(req.body);

  // 完整内容保存到文件
  const logContent = `
时间: ${new Date().toISOString()}
用户: ${username}
助手: ${assistantName}
平台: ${platform}
---
问题: ${req.body.message}
---
回答: ${aiResponse.content}
---
消息数量: 1
  `;

  // 保存到文件 (按登录记录ID命名)
  const logFilePath = path.join('logs', `${req.loginLogId}.txt`);
  fs.writeFileSync(logFilePath, logContent);

  // 记录到数据库
  await ChatLog.create({
    userId,
    username,
    assistantName,
    platform,
    conversationId: aiResponse.conversationId,
    messageCount: 1,
    logFilepath: logFilePath
  });

  // 返回流式响应
  return aiResponse;
};
```

### 6. API错误处理

**统一错误响应**:
```typescript
class AIIntegrationError extends Error {
  constructor(
    public platform: string,
    public originalError: any,
    public statusCode?: number
  ) {
    super(`[AI Platform Error - ${platform}]: ${originalError.message}`);
    this.name = 'AIIntegrationError';
  }
}

// 错误处理中间件
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof AIIntegrationError) {
    return res.status(502).json({
      success: false,
      message: `AI平台连接失败: ${err.message}`,
      platform: err.platform,
      details: err.originalError.message
    });
  }

  // 其他错误...
  res.status(500).json({
    success: false,
    message: '服务器内部错误',
    error: err.message
  });
};
```

**常见错误场景**:
| 错误类型 | 原因 | 处理方式 |
|----------|------|----------|
| 连接超时 | AI平台网络不可达 | 返回超时提示，建议管理员检查 |
| API密钥错误 | 密钥配置错误或已过期 | 返回认证错误，提示重新配置 |
| 文件上传失败 | 文件格式不支持或大小超限 | 返回文件验证错误 |
| 并发限制 | API调用频率超限 | 返回限流错误，建议重试 |

---

## 部署架构

### 1. Docker Compose部署

**服务编排**:
```yaml
services:
  # 数据库服务
  postgres:
    image: postgres_with_data:latest
    container_name: assistant_db
    ports: ["5432:5432"]
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data

  # 缓存服务
  redis:
    image: redis:7.2-alpine
    container_name: assistant_redis
    ports: ["6379:6379"]
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

  # 后端服务
  backend:
    build: ./backend
    container_name: assistant_backend
    ports: ["3005:3005"]
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      REDIS_HOST: redis
      JWT_SECRET: ${JWT_SECRET}
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3005/health"]
      interval: 30s

  # 前端服务
  frontend:
    build: ./frontend
    container_name: assistant_frontend
    ports: ["8081:8081"]
    environment:
      VITE_API_BASE_URL: /api
    depends_on:
      - backend

  # AI平台 (可选)
  dify_api:
    image: langgenius/dify-api:0.12.0
    ports: ["5001:5001"]
    environment:
      SECRET_KEY: ${DIFY_SECRET_KEY}
    depends_on:
      - postgres
      - redis

  maxkb:
    image: maxkb/maxkb:latest
    ports: ["8080:8080"]
    environment:
      SECRET_KEY: ${MAXKB_SECRET_KEY}

  ragflow:
    image: infiniflow/ragflow:latest
    ports: ["9380:9380"]
    volumes:
      - ragflow_data:/data

  # 文档处理服务
  markitdown:
    image: markitdown/markitdown:latest
    ports: ["8000:8000"]
```

### 2. 本地开发部署

**目录结构**:
```
公司智能化网站-修改版/
├── docs/                      # 文档
│   ├── ARCHITECTURE.md       # 架构文档 (当前)
│   └── README.md             # 项目说明
├── backend/                   # 后端
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── app.ts            # 主入口
│   │   ├── controllers/      # 控制器
│   │   ├── services/         # 业务服务
│   │   ├── routes/           # 路由
│   │   └── api_integrations/ # AI平台集成
│   └── dist/                 # 编译后代码
├── frontend/                  # 前端
│   ├── package.json
│   ├── vite.config.ts
│   ├── src/
│   │   ├── App.tsx
│   │   ├── pages/            # 页面
│   │   ├── components/       # 组件
│   │   ├── store/            # Redux状态
│   │   └── api/              # API调用
├── migrations/                # 数据库迁移
│   ├── 001_init_tables.sql
│   ├── 006_secondary_assistants_api.sql
│   └── 014_create_tools_table.sql
├── docker-compose.yml         # Docker部署
├── .env                       # 环境变量
└── platform_function_guide.md # 功能使用指南
```

### 3. 开发环境配置

**Node.js 版本要求**:
- 推荐: Node.js 18+
- 最低: Node.js 16

**数据库要求**:
- PostgreSQL 15+
- Redis 7+

**端口配置**:
```bash
# 后端
BACKEND_PORT=3005

# 前端
FRONTEND_PORT=8081

# PostgreSQL
POSTGRES_PORT=5432

# Redis
REDIS_PORT=6379

# MaxKB (可选)
MAXKB_PORT=8080

# Dify (可选)
DIFY_API_PORT=5001
DIFY_WEB_PORT=3000

# RagFlow (可选)
RAGFLOW_PORT=9380

# MarkItDown (可选)
MARKITDOWN_PORT=8000
```

### 4. 环境变量配置 (.env)

**数据库配置**:
```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=123456
POSTGRES_DB=assistant_db
POSTGRES_PORT=5432
```

**后端配置**:
```env
BACKEND_PORT=3005
NODE_ENV=production

JWT_SECRET=your_jwt_secret_key_change_in_production_please_use_random_string
JWT_EXPIRES_IN=24h
API_KEY_SECRET=your-api-key-secret-change-in-production
CORS_ORIGIN=*
```

**前端配置**:
```env
FRONTEND_PORT=8081
VITE_API_BASE_URL=/api
```

**Redis配置**:
```env
REDIS_PORT=6379
REDIS_PASSWORD=redis_password
```

**AI平台配置** (可选):
```env
# MaxKB
MAXKB_PORT=8080
MAXKB_SECRET_KEY=your_maxkb_secret_key_change_in_production
MAXKB_URL=http://maxkb:8080

# Dify
DIFY_API_PORT=5001
DIFY_WEB_PORT=3000
DIFY_API_HOST=localhost
DIFY_SECRET_KEY=your_dify_secret_key_change_in_production
DIFY_URL=http://dify_api:5001

# RagFlow
RAGFLOW_PORT=9380
RAGFLOW_URL=http://ragflow:9380

# MarkItDown
MARKITDOWN_URL=http://markitdown:8000
```

**时区配置**:
```env
TZ=Asia/Shanghai
```

### 5. 数据库迁移

**迁移文件**:
```bash
migrations/
├── 001_init_tables.sql          # 基础表结构
├── 002_insert_departments.sql   # 部门数据
├── 006_secondary_assistants_api.sql  # API配置扩展
├── 014_create_tools_table.sql   # 工具管理
└── ... (更多迁移文件)
```

**执行迁移**:
```bash
# 方式1: 使用psql客户端
psql -h localhost -U postgres -d assistant_db -f migrations/001_init_tables.sql

# 方式2: 使用后端迁移脚本 (推荐)
cd backend
npm run migrate
```

**后端迁移脚本 (`backend/src/migrate.ts`)**:
```typescript
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const migrationsDir = path.join(__dirname, '../../migrations');

function runMigrations() {
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    console.log(`Running migration: ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

    // 执行SQL
    execSync(`psql -h ${DB_HOST} -U ${DB_USER} -d ${DB_NAME} -c "${sql}"`);

    console.log(`✓ Completed: ${file}`);
  }
}
```

---

## 数据流向

### 1. 用户登录流程

```
用户输入账号密码
        ↓
POST /api/auth/login
        ↓
验证账号 (users表)
        ↓
验证密码 (bcrypt.compare)
        ↓
检查账户状态 (is_active)
        ↓
生成JWT Token
        ↓
记录登录日志 (login_logs表)
        ↓
返回Token + 用户信息
        ↓
前端存储Token (localStorage)
        ↓
设置Axios请求头 (Authorization: Bearer Token)
```

### 2. 对话流程 (以Dify为例)

```
用户选择Dify助手
        ↓
系统读取二级助手配置
        ├─ api_url: http://dify:5001
        ├─ api_key: xxx
        └─ platform: dify
        ↓
用户输入问题并发送
        ↓
POST /api/chat/stream
        ↓
后端获取当前用户标识
        ├─ user: req.user.username
        └─ 存储对话上下文
        ↓
调用Dify连接器
        ↓
发送POST /chat-messages
        ├─ user: 统一用户标识
        ├─ query: 问题
        └─ files: (可选)上传的文件ID
        ↓
Dify流式返回回答
        ↓
后端SSE转发给前端
        ↓
前端逐字显示 (打字机效果)
        ↓
完整对话保存到日志
        ├─ 文件: logs/{login_log_id}.txt
        └─ 数据库: chat_logs表
```

### 3. 文件上传流程 (Dify)

```
用户选择文件并上传
        ↓
前端: FormData.append('file', file)
        ↓
POST /api/files/upload
        ↓
后端接收文件 (Multer中间件)
        ↓
文件大小/类型校验
        ↓
调用Dify文件上传API
        ↓
POST /files/upload (Dify)
        ↓
Dify返回file_id
        ↓
返回file_id给前端
        ↓
用户发送消息时携带file_id
        ↓
POST /chat-messages (Dify)
        ├─ query: 问题
        └─ files: [{ type: 'document', upload_file_id: file_id }]
        ↓
Dify返回回答 (含文件解析结果)
```

### 4. MarkItDown文档转换流程

```
用户上传文档 (PDF/Word等)
        ↓
POST /api/tools/markitdown/convert
        ↓
读取工具配置 (tools表)
        ├─ api_url: http://markitdown:8000
        └─ is_active: true
        ↓
调用MarkItDown服务
        ↓
POST /convert
        ├─ file: 文件二进制数据
        └─ format: 源格式
        ↓
MarkItDown返回markdown内容
        ↓
记录工具使用日志
        ├─ tool_id: markitdown
        ├─ user_id: 当前用户
        ├─ status: success/failed
        └─ file_size
        ↓
返回markdown给前端展示
```

### 5. 权限检查流程

```
用户登录系统
        ↓
获取用户所属部门
        ├─ dept.category: 领导层/职能部门/生产所
        └─ dept.code: 部门编码
        ↓
查询部门权限 (department_permissions表)
        ├─ 默认权限: 基于部门分类
        │  ├─ 领导层: 所有助手
        │  ├─ 职能部门: 通用+个性化+职能部门
        │  └─ 生产所: 通用+个性化+对应所
        └─ 自定义权限: 优先级更高
        ↓
前端渲染助手列表
        ↓
用户点击助手
        ↓
后端验证权限
        ↓
用户 <-> 助手 (部门映射)
        ↓
通过 => 聊天接口
    或
拒绝 => 返回403错误
```

### 6. 数据分析流程

#### 6.1 热力图分析

```
查询用户请求: 按日/周/月统计
        ↓
聚合二级助手调用数据
        ├─ 数据来源: chat_logs表
        ├─ 维度1: 时间周期 (day/week/month)
        ├─ 维度2: 二级助手ID
        └─ 指标: 调用次数
        ↓
生成矩阵数据
        ↓
ECharts热力图渲染
        ├─ X轴: 时间周期
        ├─ Y轴: 助手列表
        └─ 颜色: 调用次数 (深-多, 浅-少)
        ↓
趋势图展示
        └─ 总调用次数随时间变化
```

#### 6.2 关键词分析

```
读取chat_logs中的提问内容
        ↓
文本分词 (中文分词库)
        ↓
统计词频
        ↓
生成词云数据
        ├─ 词大小 = 频率
        ├─ 词颜色 = 随机
        └─ 支持悬停查看次数
        ↓
TOP10关键词
        └─ 柱状图展示
        ↓
高频问题TOP10
        ├─ 问题文本匹配
        ├─ 统计重复次数
        └─ 图表/表格展示
```

---

## 权限系统

### 1. 部门分类

| 部门分类 | 包含部门 | 权限特征 |
|----------|----------|----------|
| **领导层** | ① 分公司领导<br>④ 副总工程师、专家委员会 | **所有助手** (最高权限) |
| **职能部门** | ② 综合管理部<br>③ 财务部<br>⑤ 人力资源部<br>⑥ 技术质量部<br>⑦ 安全环保部<br>⑧ 采购部<br>⑨ 信息技术部<br>⑰ 生产运营部 | **通用 + 个性化 + 职能部门助手** |
| **生产所** | ⑩ 核岛设计所<br>⑪ 常规岛设计所<br>⑫ 电气设计所<br>⑬ 仪控设计所<br>⑭ 土建设计所<br>⑮ 设备设计所<br>⑯ 系统设计所 | **通用 + 个性化 + 对应所助手** |

### 2. 权限矩阵模型

```
一级标签 (矩阵行)
    ├── 二级窗口 (对象)
        ├── 通用助手 (所有用户)
        ├── 个性化助手 (所有用户)
        ├── 职能部门助手 (仅职能部门)
        ├── 生产所助手 (仅对应所)
        └── 特殊助手 (自定义配置)
```

### 3. 权限控制实现

**数据库存储**:
```sql
-- 部门权限表
INSERT INTO department_permissions (department_id, primary_assistant_id, is_custom) VALUES
-- ① 领导层权限 (默认全选，存储在表中作为备份)
(1, 1, FALSE),  -- 领导层访问一级标签1
(1, 2, FALSE),  -- 领导层访问一级标签2
...

-- ⑤ 职能部门权限 (示例)
(5, 1, FALSE),  -- 人力资源部访问通用助手
(5, 2, FALSE),  -- 人力资源部访问个性化助手
(5, 10, FALSE), -- 人力资源部访问职能部门助手
...

-- ⑩ 生产所权限 (示例)
(10, 1, FALSE), -- 核岛设计所访问通用助手
(10, 2, FALSE), -- 核岛设计所访问个性化助手
(10, 15, FALSE), -- 核岛设计所访问核岛设计所助手
...
```

**权限检查逻辑**:
```typescript
// 后端权限检查
function checkUserPermission(userId: string, primaryAssistantId: string): boolean {
  // 1. 获取用户部门
  const user = await User.findById(userId, { include: ['department'] });
  const dept = user.department;

  // 2. 查询自定义权限
  const customPermission = await DepartmentPermission.findOne({
    where: {
      department_id: dept.id,
      primary_assistant_id: primaryAssistantId,
      is_custom: true
    }
  });

  // 有自定义权限，直接返回
  if (customPermission) return true;

  // 3. 计算默认权限
  const defaultPermission = getDefaultPermission(dept.category, dept.code, primaryAssistantId);

  return defaultPermission;
}

// 默认权限计算
function getDefaultPermission(deptCategory: string, deptCode: string, assistantId: string): boolean {
  // 领导层: 全部允许
  if (deptCategory === '领导层') return true;

  // 查询一级标签类型
  const assistant = await PrimaryAssistant.findById(assistantId);

  // 通用助手 (系统内置)
  if (assistant.tags.includes('通用')) return true;

  // 个性化助手 (系统内置)
  if (assistant.tags.includes('个性化')) return true;

  // 职能部门助手
  if (assistant.tags.includes('职能部门')) {
    return deptCategory === '职能部门';
  }

  // 生产所助手
  if (assistant.tags.includes('生产所')) {
    // ⑩-⑯ 核岛、常规岛、电气、仪控、土建、设备、系统
    const assistantDeptCode = extractDeptCodeFromAssistant(assistant);
    return deptCode === assistantDeptCode;
  }

  // 默认拒绝
  return false;
}
```

**前端权限过滤**:
```typescript
// 获取用户可用助手列表
async function getAccessibleAssistants(userId: string) {
  // 获取所有一级标签
  const allPrimary = await api.get('/assistants/primary');

  // 批量检查权限
  const accessiblePrimary = await Promise.all(
    allPrimary.map(async (assistant: any) => {
      const hasPermission = await api.get(`/assistants/check/${assistant.id}`);
      return { ...assistant, hasPermission };
    })
  );

  // 过滤无权限的标签
  return accessiblePrimary.filter(a => a.hasPermission);
}
```

### 4. 权限管理操作

**批量更新权限**:
```typescript
// 权限矩阵更新接口
POST /api/admin/permissions/batch
{
  "department_id": 5,  // 人力资源部
  "assistant_ids": [1, 2, 10, 11],  // 选中的助手IDs
  "is_custom": true  // 标记为自定义权限
}

// 执行逻辑:
// 1. 删除该部门所有自定义权限记录
// 2. 插入新的权限记录
// 3. 添加 is_custom = true 标记
// 4. 权限立即生效
```

**重置为默认权限**:
```typescript
// 重置特定部门的权限
POST /api/admin/permissions/reset
{
  "department_id": 5
}

// 执行逻辑:
// 1. 删除该部门所有 is_custom = true 的记录
// 2. 权限恢复到 defaults 规则
// 3. 操作立即生效
```

**权限配置建议**:
- ✅ 领导层默认全权，但可进行特殊限制
- ✅ 职能部门和生产所的权限尽量使用默认规则
- ✅ 自定义权限仅用于特殊场景
- ✅ 权限调整建议在非高峰时段进行
- ✅ 重置权限前备份当前配置

---

## 开发配置

### 1. 前端开发

**启动命令**:
```bash
# 方式1: 自动安装依赖并启动
npm run install:all

# 启动前端单独开发
cd frontend
npm install
npm run dev

# 方式2: 在项目根目录同时启动前后端 (Windows)
npm run dev:backend  # Windows PowerShell 或 CMD
npm run dev:frontend
```

**前端项目结构**:
```
frontend/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── index.html
└── src/
    ├── main.tsx                  # 应用入口
    ├── App.tsx                   # 主组件
    ├── router/                   # 路由配置
    │   └── index.tsx
    ├── pages/                    # 页面组件
    │   ├── Login.tsx
    │   ├── Register.tsx
    │   ├── Dashboard.tsx         # 主界面
    │   ├── AdminPanel.tsx        # 管理面板
    │   └── MainDashboard.tsx     # 主界面 (对话)
    ├── components/               # 通用组件
    │   ├── Auth/
    │   │   ├── LoginForm.tsx
    │   │   └── RegisterForm.tsx
    │   ├── Admin/
    │   ├── Chat/
    │   └── shared/               # UI组件库
    ├── store/                    # Redux状态管理
    │   ├── index.ts
    │   ├── slices/
    │   │   ├── authSlice.ts
    │   │   ├── assistantSlice.ts
    │   │   └── chatSlice.ts
    │   └── hooks.ts
    ├── services/                 # API服务
    │   ├── api.ts
    │   ├── auth.ts
    │   ├── assistant.ts
    │   └── chat.ts
    ├── types/                    # TypeScript类型定义
    │   └── index.ts
    ├── utils/                    # 工具函数
    │   ├── helpers.ts
    │   └── validators.ts
    └── styles/                   # 样式
        └── globals.css
```

**前端关键依赖**:
```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "@reduxjs/toolkit": "^2.0.0",
    "react-redux": "^9.0.0",
    "axios": "^1.6.0",
    "tailwindcss": "^3.3.0",
    "echarts": "^5.4.3",
    "highlight.js": "^11.9.0",
    "marked": "^11.0.0",
    "dayjs": "^1.11.10"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@types/node": "^20.0.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0"
  }
}
```

### 2. 后端开发

**启动命令**:
```bash
# 方式1: 开发模式 (热重载)
cd backend
npm install
npm run dev

# 方式2: 构建并运行
npm run build
npm run start

# 方式3: 单独启动后端 (项目根目录)
npm run start:backend
```

**后端项目结构**:
```
backend/
├── package.json
├── tsconfig.json
├── build.ts
├── migrate.ts                    # 数据库迁移
├── src/
│   ├── app.ts                    # Express应用主入口
│   ├── server.ts                 # HTTP服务器
│   ├── config/
│   │   ├── index.ts
│   │   ├── database.ts
│   │   └── redis.ts
│   ├── database/
│   │   ├── index.ts
│   │   ├── models/               # Sequelize模型 (如果使用)
│   │   └── repositories/         # 数据访问层
│   ├── controllers/              # 控制器层
│   │   ├── auth.controller.ts
│   │   ├── admin.controller.ts
│   │   ├── chat.controller.ts
│   │   ├── chatLogs.controller.ts
│   │   ├── file.controller.ts
│   │   ├── tools.controller.ts
│   │   └── logs.controller.ts
│   ├── services/                 # 业务逻辑层
│   │   ├── auth.service.ts
│   │   ├── user.service.ts
│   │   ├── permission.service.ts
│   │   ├── assistant.service.ts
│   │   ├── aiIntegration.service.ts
│   │   ├── file.service.ts
│   │   ├── chatLogs.service.ts
│   │   └── analytics.service.ts
│   ├── routes/                   # 路由层
│   │   ├── auth.routes.ts
│   │   ├── admin.routes.ts
│   │   ├── assistant.routes.ts
│   │   ├── chat.routes.ts
│   │   ├── file.routes.ts
│   │   └── tools.routes.ts
│   ├── middleware/               # 中间件
│   │   ├── auth.middleware.ts
│   │   ├── rateLimit.middleware.ts
│   │   ├── upload.middleware.ts
│   │   └──验证中间件/            # 参数校验
│   ├── api_integrations/         # AI平台集成
│   │   ├── connector.ts          # 统一接口
│   │   ├── dify.js               # Dify连接器
│   │   ├── maxkb.js              # MaxKB连接器
│   │   └── ragflow.js            # RagFlow连接器
│   ├── utils/                    # 工具函数
│   │   ├── logger.ts
│   │   ├── jwt.ts
│   │   ├── validator.ts
│   │   └── helpers.ts
│   └── types/                    # 类型定义
│       └── index.ts
├── logs/                         # 日志文件目录
└── dist/                         # 编译输出目录
```

**后端关键依赖**:
```json
{
  "dependencies": {
    "express": "^4.18.0",
    "cors": "^2.8.0",
    "dotenv": "^16.0.0",
    "pg": "^8.11.0",
    "redis": "^4.6.0",
    "jsonwebtoken": "^9.0.0",
    "bcrypt": "^5.1.0",
    "multer": "^1.4.0",
    "dayjs": "^1.11.0",
    "uuid": "^9.0.0",
    "axios": "^1.6.0",
    "stripe": "^14.0.0"
  },
  "devDependencies": {
    "typescript": "^5.3.0",
    "tsx": "^4.0.0",
    "@types/express": "^4.17.0",
    "@types/node": "^20.0.0",
    "@types/bcrypt": "^5.0.0",
    "@types/multer": "^1.4.0"
  }
}
```

### 3. 数据库开发

**本地数据库连接**:
```bash
# PostgreSQL连接
psql -h localhost -U postgres -d assistant_db -W

# 或使用pgAdmin图形化工具
# 默认端口: 5432
```

**Redis连接**:
```bash
# Redis CLI
redis-cli

# 常用命令
keys *                  # 查看所有key
get key                 # 获取值
set key value           # 设置值
expire key seconds      # 设置过期时间
```

**常用SQL**:
```sql
-- 1. 查看所有表
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';

-- 2. 查询用户和部门信息
SELECT u.username, u.display_name, d.name as department
FROM users u
JOIN departments d ON u.department_id = d.id;

-- 3. 查询用户权限
SELECT p.*, pa.name as assistant_name
FROM department_permissions p
JOIN primary_assistants pa ON p.primary_assistant_id = pa.id
WHERE p.department_id = ?;

-- 4. 查询对话日志统计
SELECT platform, COUNT(*) as count, DATE(created_at) as date
FROM chat_logs
GROUP BY platform, DATE(created_at)
ORDER BY date DESC;

-- 5. 查询工具使用情况
SELECT t.display_name, COUNT(tul.id) as usage_count, tul.status
FROM tools t
LEFT JOIN tool_usage_logs tul ON t.id = tul.tool_id
GROUP BY t.id, tul.status;
```

### 4. 环境配置

**Windows 开发环境**:
```powershell
# 1. 安装 Node.js 18+
# 下载地址: https://nodejs.org/en/download

# 2. 安装 PostgreSQL 15+
# 下载地址: https://www.postgresql.org/download/windows/
# 使用 pgAdmin 管理数据库

# 3. 安装 Redis
# 下载地址: https://github.com/microsoftarchive/redis/releases
# 启动服务: redis-server.exe

# 4. 安装 Git (可选)
# https://git-scm.com/download/win

# 5. 验证安装
node --version      # v18.x
npm --version       # 9.x
psql --version      # 15.x
```

**项目环境配置**:
```env
# backend/.env
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=assistant_db
DB_USER=postgres
DB_PASSWORD=123456
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=dev_jwt_secret_key_for_development_only
JWT_EXPIRES_IN=24h
CORS_ORIGIN=*
PORT=3005

# frontend/.env
VITE_API_BASE_URL=http://localhost:3005/api
```

### 5. 开发工具推荐

| 工具 | 用途 | 推荐 |
|------|------|------|
| VSCode | 代码编辑器 | ✅ 必需 |
| Postman/Insomnia | API调试 | ✅ 建议 |
| pgAdmin/Navicat | PostgreSQL管理 | 建议 |
| RedisInsight | Redis可视化 | 可选 |
| Docker Desktop | Docker开发 | 可选 |
| Git | 版本控制 | 建议 |
| Prisma (可选) | ORM | 实验性 |

**VSCode 推荐插件**:
- ESLint
- Prettier
- TypeScript React (vscode-styled-components)
- Tailwind CSS IntelliSense
- PostgreSQL (mtxr.sqltools)
- Docker

---

## 总结

### 架构特点

**优点**:
1. ✅ **模块化设计**: 清晰的分层架构 (Controller → Service → Repository)
2. ✅ **扩展性强**: 支持多平台AI集成 (Dify/MaxKB/RagFlow)
3. ✅ **权限系统**: 基于部门的精细化权限控制
4. ✅ **数据可视**: 丰富的图表和数据分析功能
5. ✅ **用户体验**: 流畅的流式对话、文件上传、Markdown渲染
6. ✅ **安全考虑**: JWT认证、权限验证、数据隔离
7. ✅ **部署灵活**: 支持Docker和本地部署

**注意事项**:
1. ⚠️ **性能优化**: 大量并发时需配置Redis缓存和数据库连接池
2. ⚠️ **安全加固**: 生产环境需修改所有默认密钥和密码
3. ⚠️ **AI平台限制**: MaxKB/RagFlow当前不支持文件上传
4. ⚠️ **日志存储**: 对话日志按文件存储，需定期清理和归档
5. ⚠️ **跨域问题**: 开发环境注意CORS配置

### 版本记录

| 版本 | 日期 | 说明 |
|------|------|------|
| v1.0 | 2026-01-15 | 初始架构文档创建 |
| | | 记录当前项目结构 |
| | | 整理核心功能模块 |
| | | 完善API集成方案 |

---

## 附录

### A. 常见命令速查

```bash
# 项目初始化
npm run install:all          # 安装所有依赖

# 开发启动
npm run dev:backend          # 启动后端开发服务器
npm run dev:frontend         # 启动前端开发服务器

# 构建
cd backend && npm run build  # 后端构建
cd frontend && npm run build # 前端构建

# Docker (如需)
docker-compose up -d         # 后台启动
docker-compose down          # 停止服务
docker-compose logs -f       # 查看日志

# 数据库
# 使用 pgAdmin 或命令行管理
```

### B. 技术栈版本

| 组件 | 版本 | 备注 |
|------|------|------|
| Node.js | 18.x+ | 运行时 |
| React | 18.2.0 | 前端框架 |
| TypeScript | 5.3.0 | 类型系统 |
| Express | 4.18.x | 后端框架 |
| PostgreSQL | 15.x | 主数据库 |
| Redis | 7.x | 缓存 |
| Vite | 5.x | 构建工具 |
| Redux Toolkit | 2.x | 状态管理 |

### C. 核心文件速查

| 文件类型 | 路径 | 说明 |
|------|------|------|
| 主入口 | `backend/src/app.ts` | Express应用入口 |
| API路由 | `backend/src/routes/` | 所有路由定义 |
| 业务逻辑 | `backend/src/services/` | 核心业务处理 |
| AI集成 | `backend/src/api_integrations/` | 平台连接器 |
| 前端入口 | `frontend/src/main.tsx` | React应用入口 |
| 状态管理 | `frontend/src/store/` | Redux配置 |
| 数据库迁移 | `migrations/*.sql` | 表结构变更 |
| 环境配置 | `.env` | 环境变量 |
| Docker编排 | `docker-compose.yml` | 容器部署 |

---

**文档结束**

*