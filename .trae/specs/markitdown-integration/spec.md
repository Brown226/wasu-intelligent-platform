# MarkItDown 服务整合到现有网站 Spec

## Why

当前网站使用外部 MarkItDown 服务进行文件转换，存在以下问题：
1. 依赖外部服务，增加网络延迟和稳定性风险
2. 数据传输需要额外的 API 调用开销
3. 无法充分利用 MarkItDown 的高级功能（如 AI 驱动的 PPT 生成）
4. 离线部署复杂，需要维护独立的服务容器

通过整合 MarkItDown 核心功能到现有网站，可以实现：
- 减少外部依赖，提高系统稳定性
- 降低文件转换延迟，提升用户体验
- 支持离线部署，简化部署流程
- 扩展高级功能（AI 驱动的 PPT 生成、模板映射等）

## What Changes

### 核心变化
- **新增**：MarkItDown Python 包作为后端依赖
- **重构**：文件转换逻辑从外部 API 调用改为本地服务调用
- **新增**：MarkItDownService 类的功能增强
- **新增**：支持多种文件格式的转换（PDF、Word、Excel、PPT 等）
- **新增**：可选的 AI 驱动 PPT 生成功能
- **修改**：后端 chatController 中的文件处理流程
- **新增**：数据库工具配置表中的 MarkItDown 工具配置

### 架构调整
- **当前架构**：前端 → 后端 API → 外部 MarkItDown 服务
- **新架构**：前端 → 后端 API → 本地 MarkItDown 库（可选：外部服务）

### **BREAKING** Changes
- 移除对外部 MarkItDown 服务的强制依赖
- 文件转换 API 端点 `/api/chat/convert-file` 的实现逻辑变更
- MarkItDownService 类的构造函数参数变更（从 API URL 改为使用本地库）

## Impact

### Affected specs
- **文件转换功能**：支持更多文件格式，提升转换速度
- **API 端点**：`/api/chat/convert-file` 和 `/api/chat/upload` 的实现变更
- **工具服务**：MarkItDown 工具的配置和使用方式
- **部署架构**：简化 Docker 部署，减少服务依赖

### Affected code
- **后端**：
  - `backend/src/services/markitdownService.ts` - 重构为使用本地 Python 库
  - `backend/src/controllers/chatController.ts` - 修改文件处理逻辑
  - `backend/src/services/toolService.ts` - MarkItDown 工具配置
  - `backend/src/routes/chatRoutes.ts` - API 端点实现
  
- **前端**：
  - `frontend/src/components/Chat/MainChat/InputArea.tsx` - 文件上传和转换 UI
  - `frontend/src/services/conversationService.ts` - 文件转换 API 调用
  
- **数据库**：
  - `tools` 表 - MarkItDown 工具配置
  - `tool_usage_logs` 表 - 使用日志记录

## ADDED Requirements

### Requirement: MarkItDown 本地集成
系统 SHALL 将 MarkItDown Python 库集成到后端，支持本地文件转换功能。

#### Scenario: 用户上传文件进行转换
- **WHEN** 用户通过聊天界面上传文件（PDF、Word、Excel 等）
- **THEN** 系统使用本地 MarkItDown 库将文件转换为 Markdown 格式
- **THEN** 转换过程在 5 秒内完成（对于普通文档）
- **THEN** 转换后的 Markdown 内容显示在聊天输入框中

### Requirement: 多格式文件支持
系统 SHALL 支持以下文件格式的转换：
- 文档格式：PDF (.pdf), Word (.docx, .doc), Excel (.xlsx, .xls), PowerPoint (.pptx, .ppt)
- 文本格式：纯文本 (.txt), Markdown (.md), CSV (.csv), JSON (.json), XML (.xml)
- 电子书：EPUB (.epub)
- 邮件：Outlook (.msg)
- 压缩包：ZIP (.zip)
- 图片：PNG, JPG, GIF, SVG（OCR 识别文字）
- 音频：MP3, WAV, M4A（语音转文字）

### Requirement: 文件转换预览
系统 SHALL 在文件转换前提供预览功能，显示：
- 文件名和大小
- 文件类型
- 预计转换时间
- 支持的功能（如 AI 增强、模板映射等）

### Requirement: AI 驱动的 PPT 生成（可选）
系统 SHALL 提供 AI 驱动的 PPT 生成功能：
- 支持从 Markdown 内容生成 PPT
- 支持自定义 PPT 模板
- 支持语义分析和内容映射
- 支持进度跟踪和异步任务处理

### Requirement: 转换进度追踪
系统 SHALL 提供文件转换进度追踪功能：
- 实时显示转换进度（0-100%）
- 显示当前转换阶段（解析、转换、生成等）
- 支持取消正在进行的转换任务

### Requirement: 转换错误处理
系统 SHALL 提供详细的转换错误信息：
- 文件格式不支持
- 文件损坏或加密
- 文件大小超限
- 转换超时
- 资源不足

### Requirement: 工具使用日志
系统 SHALL 记录 MarkItDown 工具的使用日志：
- 用户 ID
- 输入文件信息
- 输出内容摘要
- 转换状态（成功/失败）
- 错误信息（如果失败）
- 转换耗时

## MODIFIED Requirements

### Requirement: 文件转换服务
**原要求**：通过外部 API 调用 MarkItDown 服务进行文件转换

**修改后**：优先使用本地 MarkItDown 库进行转换，支持回退到外部服务（如果配置）

**实现细节**：
1. `MarkItDownService` 类重构为使用 Python 子进程调用 MarkItDown 库
2. 添加配置项 `MARKITDOWN_USE_LOCAL` 控制使用本地或外部服务
3. 本地服务失败时，可配置回退到外部服务

### Requirement: 文件转换 API
**原要求**：`POST /api/chat/convert-file` 接收文件并转发到外部 MarkItDown 服务

**修改后**：接收文件后使用本地 MarkItDown 库转换，支持更多格式和选项

**实现细节**：
1. 使用 `multer` 处理文件上传
2. 调用本地 Python 脚本执行转换
3. 返回 Markdown 内容和元数据（标题、页数等）
4. 支持查询参数控制转换选项（如是否启用 OCR、AI 增强等）

### Requirement: MarkItDown 工具配置
**原要求**：在 `tools` 表中配置 MarkItDown 服务的 API URL

**修改后**：配置 MarkItDown 的使用模式和本地 Python 环境路径

**配置项**：
- `use_local`: 是否使用本地模式（布尔值）
- `python_path`: Python 解释器路径
- `venv_path`: 虚拟环境路径
- `api_url`: 外部服务 URL（可选，用于回退）

## REMOVED Requirements

### Requirement: 外部 MarkItDown 服务强制依赖
**Reason**: 整合后不再强制依赖外部服务
**Migration**: 已部署外部服务的用户可以保留配置作为回退选项

### Requirement: 独立的 MarkItDown Docker 容器
**Reason**: 功能整合到主应用后不再需要独立容器
**Migration**: 
1. 备份自定义模板和配置
2. 更新 Docker Compose 配置移除 markitdown 服务
3. 将模板文件迁移到主应用目录

## Technical Architecture

### 整合架构图

```
┌─────────────┐
│   前端 UI   │
│  (React)    │
└──────┬──────┘
       │ HTTP
       │
┌──────▼──────┐      ┌──────────────────┐
│  后端 API   │─────▶│ MarkItDownService│
│  (Node.js)  │      │   (TypeScript)   │
└──────┬──────┘      └────────┬─────────┘
       │                      │
       │         ┌────────────▼──────────┐
       │         │   Python Subprocess   │
       │         │  Call MarkItDown CLI  │
       │         └────────────┬──────────┘
       │                      │
       │         ┌────────────▼──────────┐
       │         │  MarkItDown Library   │
       │         │      (Python)         │
       │         └────────────┬──────────┘
       │                      │
       │         ┌────────────▼──────────┐
       │         │  Converters:          │
       │         │  - PDF, DOCX, XLSX    │
       │         │  - PPTX, EPUB, etc.   │
       │         └───────────────────────┘
       │
┌──────▼──────┐
│  PostgreSQL │
│  (Database) │
└─────────────┘
```

### 核心组件

#### 1. MarkItDownService (TypeScript)
```typescript
interface MarkItDownService {
  convertFile(filePath: string, options?: ConversionOptions): Promise<ConversionResult>
  convertStream(stream: Readable, options?: ConversionOptions): Promise<ConversionResult>
  testConnection(): Promise<boolean>
}
```

#### 2. Python 桥接层
```python
# markitdown_wrapper.py
def convert_file(input_path, output_format='markdown', options=None):
    md = MarkItDown(enable_builtins=True)
    result = md.convert(input_path)
    return {
        'markdown': result.markdown,
        'title': result.title,
        'metadata': result.metadata
    }
```

#### 3. 数据库配置
```sql
-- tools 表新增配置
ALTER TABLE tools ADD COLUMN config JSONB;
-- MarkItDown 配置示例
{
  "use_local": true,
  "python_path": "/usr/bin/python3",
  "venv_path": "/app/markitdown-venv",
  "api_url": "http://localhost:8000"
}
```

## Performance Requirements

### 转换性能
- **小文件** (<1MB): 转换时间 < 3 秒
- **中等文件** (1-10MB): 转换时间 < 10 秒
- **大文件** (10-50MB): 转换时间 < 30 秒
- **并发支持**: 同时处理 10 个转换任务

### 资源占用
- **内存**: 单个转换任务 < 500MB
- **CPU**: 转换时 CPU 使用率 < 80%
- **磁盘**: 临时文件自动清理，保留时间 < 5 分钟

## Security Requirements

### 文件安全
- 文件大小限制：最大 50MB
- 文件类型白名单验证
- 临时文件加密存储
- 转换完成后立即删除临时文件

### 用户隔离
- 不同用户的转换任务隔离
- 临时文件使用用户 ID 作为目录前缀
- 禁止访问其他用户文件

## Testing Requirements

### 单元测试
- MarkItDownService 类的单元测试
- Python 桥接层的单元测试
- 文件格式验证的单元测试

### 集成测试
- 文件上传 → 转换 → 返回结果的端到端测试
- 各种文件格式的转换测试
- 错误处理和边界条件测试

### 性能测试
- 并发转换任务测试
- 大文件转换性能测试
- 内存泄漏检测

## Migration Plan

### 阶段 1: 准备阶段
1. 在 `packages/` 目录下安装 MarkItDown Python 包
2. 创建 Python 虚拟环境
3. 测试 MarkItDown 库的基本功能

### 阶段 2: 开发阶段
1. 重构 `MarkItDownService` 类
2. 实现 Python 桥接层
3. 修改 `chatController` 中的文件处理逻辑
4. 更新数据库工具配置

### 阶段 3: 测试阶段
1. 单元测试和集成测试
2. 性能测试和优化
3. 用户验收测试

### 阶段 4: 部署阶段
1. 更新 Docker 镜像构建脚本
2. 更新 Docker Compose 配置
3. 部署到生产环境
4. 监控和回滚计划

## Rollback Plan

如果整合后出现问题，可以回退到原架构：
1. 保留外部 MarkItDown 服务配置
2. 设置 `MARKITDOWN_USE_LOCAL=false` 切换回外部服务
3. 恢复原 Docker Compose 配置
4. 重启服务

## Success Metrics

### 技术指标
- 文件转换延迟降低 50% 以上
- 系统可用性提升至 99.9%
- 转换错误率降低至 1% 以下

### 业务指标
- 用户满意度提升
- 支持的文件格式增加至 20+ 种
- 部署复杂度降低（减少 1 个外部服务依赖）
