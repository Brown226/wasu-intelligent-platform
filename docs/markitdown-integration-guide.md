# MarkItDown 整合指南

## 目录

1. [概述](#概述)
2. [架构设计](#架构设计)
3. [环境配置](#环境配置)
4. [API 使用文档](#api-使用文档)
5. [故障排查](#故障排查)
6. [性能优化](#性能优化)

## 概述

### 什么是 MarkItDown？

MarkItDown 是一个强大的文件转换工具，支持将 20+ 种文件格式转换为 Markdown 格式。通过整合 MarkItDown 到现有网站，我们实现了：

- ✅ 本地文件转换（无需外部服务）
- ✅ 支持 PDF、Word、Excel、PPT 等格式
- ✅ 图片 OCR 识别
- ✅ 音频转文字
- ✅ 转换进度追踪
- ✅ 错误处理和重试机制

### 支持的格式

**文档格式**: PDF, DOCX, DOC, PPTX, PPT, XLSX, XLS  
**文本格式**: TXT, MD, CSV, JSON, XML, HTML, HTM  
**电子书**: EPUB  
**邮件**: Outlook MSG  
**压缩包**: ZIP  
**图片**: PNG, JPG, JPEG, GIF, SVG, WEBP (支持 OCR)  
**音频**: MP3, WAV, M4A (支持语音转文字)

## 架构设计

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
  isFormatSupported(filename: string): boolean
  getSupportedFormats(): string[]
}
```

#### 2. PythonProcessManager

- 子进程池管理
- 并发控制（可配置）
- 超时检测
- JSON 输出解析
- 资源泄漏防护

#### 3. ConversionProgressService

- 任务 ID 生成和管理
- 进度更新（0-100%）
- 阶段显示（解析、转换、生成）
- 预计剩余时间计算

## 环境配置

### 后端配置

#### 1. 安装 MarkItDown Python 包

```bash
cd backend
python3 -m venv markitdown-venv
source markitdown-venv/bin/activate  # Linux/Mac
# 或
markitdown-venv\Scripts\activate  # Windows

pip install markitdown
```

#### 2. 配置环境变量

在 `.env` 文件中添加：

```bash
# MarkItDown 配置
MARKITDOWN_USE_LOCAL=true
MARKITDOWN_PYTHON_PATH=/usr/bin/python3
MARKITDOWN_VENV_PATH=/app/backend/markitdown-venv
MARKITDOWN_TIMEOUT=60
MARKITDOWN_MAX_CONCURRENT=5
```

#### 3. 数据库迁移

运行迁移脚本：

```bash
psql -U assistant_user -d assistant_db -f migrations/017_add_markitdown_config.sql
```

验证配置：

```sql
SELECT name, display_name, is_active, config->>'use_local' as use_local 
FROM tools 
WHERE name = 'markitdown';
```

### 前端配置

无需特殊配置，前端会自动使用新的 API 端点。

## API 使用文档

### 文件转换 API

#### 1. 转换文件为 Markdown

**端点**: `POST /api/chat/convert-file`

**请求**:
```
Content-Type: multipart/form-data

file: [二进制文件]
```

**响应**:
```json
{
  "success": true,
  "data": {
    "markdown": "# Document Title\n\nContent...",
    "title": "Document Title",
    "metadata": {
      "pageCount": 10,
      "author": "John Doe"
    },
    "file_size": 1024,
    "conversion_time": 2500
  }
}
```

**错误响应**:
```json
{
  "success": false,
  "error": {
    "type": "UNSUPPORTED_FORMAT",
    "message": "不支持的文件格式",
    "solution": "请上传支持的文件格式：PDF, DOCX, XLSX 等"
  }
}
```

#### 2. 查询转换进度

**端点**: `GET /api/chat/conversion-progress/:taskId`

**响应**:
```json
{
  "taskId": "conv_1234567890_abc",
  "status": "processing",
  "progress": 65,
  "stage": "converting",
  "estimatedTimeRemaining": 3500
}
```

#### 3. 取消转换任务

**端点**: `POST /api/chat/conversion-cancel/:taskId`

**响应**:
```json
{
  "success": true,
  "message": "转换任务已取消"
}
```

### 前端使用示例

```typescript
import { convertFileToMarkdown } from './services/conversationService'

// 转换文件
const file = document.querySelector('input[type="file"]').files[0]

try {
  const result = await convertFileToMarkdown(file, {
    timeout: 60000,
    maxRetries: 3,
    onProgress: (progress) => {
      console.log(`进度：${progress.progress}% - ${progress.message}`)
    }
  })
  
  console.log('转换结果:', {
    markdown: result.markdown,
    title: result.title,
    conversionTime: result.conversion_time
  })
} catch (error) {
  console.error('转换失败:', error.message)
}
```

## 故障排查

### 常见问题

#### 1. MarkItDown 未安装

**错误**: `Python 脚本不存在` 或 `ModuleNotFoundError: No module named 'markitdown'`

**解决方案**:
```bash
cd backend
python3 -m venv markitdown-venv
source markitdown-venv/bin/activate
pip install markitdown
```

#### 2. 转换超时

**错误**: `转换超时`

**解决方案**:
- 增加 `MARKITDOWN_TIMEOUT` 值（默认 60 秒）
- 检查文件大小，大文件需要更长时间
- 检查服务器 CPU 和内存使用情况

#### 3. 格式不支持

**错误**: `不支持的文件格式`

**解决方案**:
- 确认文件格式在支持列表中
- 检查文件扩展名是否正确
- 某些格式可能需要额外的 Python 依赖

#### 4. 并发数过高

**错误**: `无法创建新进程` 或性能下降

**解决方案**:
- 降低 `MARKITDOWN_MAX_CONCURRENT` 值
- 增加服务器资源（CPU/内存）
- 实现请求队列

#### 5. Markdown 逆向转换返回 500

**错误**: 前端调用 `/api/chat/reverse-convert` 返回 500

**原因**:
- 后端转发到 MarkItDown `reverse-convert` 接口时缺少 `output_format` 字段
- 下游服务会按参数缺失返回错误，最终在控制器层表现为 500

**解决方案**:
- 确认后端 `MarkItDownService.reverseConvert` 已向 `FormData` 写入 `output_format`
- 使用 `docx/xlsx/pptx/pdf/html` 等合法格式值
- 通过后端日志确认下游返回的真实错误信息

#### 6. 文件转换显示 UNKNOWN_ERROR

**错误**: 前端显示 `文件转换失败: {type: UNKNOWN_ERROR, message: 未知错误}`

**原因**:
- 上传接口失败时抛出的是普通对象而不是标准转换错误对象
- 前端分片上传路径依赖 `/api/chat/upload/init|chunk|complete`，后端未实现这些路由

**解决方案**:
- 上传失败统一抛出带 `type/message/status` 的转换错误对象
- 当前后端仅支持同步 `POST /api/chat/convert-file`，前端应走该路径
- 文件大小需控制在后端路由限制 `50MB` 以内

#### 7. 文件转换返回 SERVER_ERROR 且提示 404

**错误**: 前端显示 `Request failed with status code 404`

**原因**:
- 后端 `MarkItDownService.convertStream` 调用了错误的下游路径 `/api/convert`
- 实际 MarkItDown 服务转换端点为 `/convert`

**解决方案**:
- 将后端转换调用路径修正为 `${MARKITDOWN_API_URL}/convert`
- 通过健康检查 `/health` 和一次小文件转换确认服务可用

#### 8. 重试提示“找不到文件引用，无法重试”

**错误**: 点击重试后控制台输出“找不到文件引用，无法重试”

**原因**:
- 文件引用在转换成功后才写入，首次失败时没有可重试的文件对象

**解决方案**:
- 在转换请求发起前就保存 `conversionId -> File` 的映射
- 转换成功或用户清理进度后再释放对应引用

### 日志查看

后端日志位置：
```bash
# Docker 部署
docker logs assistant_backend

# 直接部署
tail -f /opt/intelligent-platform/backend/logs/app.log
```

## 性能优化

### 1. 调整并发数

根据服务器配置调整：

```bash
# 4 CPU / 8G 内存
MARKITDOWN_MAX_CONCURRENT=5

# 8 CPU / 16G 内存
MARKITDOWN_MAX_CONCURRENT=10

# 16 CPU / 32G 内存
MARKITDOWN_MAX_CONCURRENT=20
```

### 2. 优化超时时间

```bash
# 小文件为主
MARKITDOWN_TIMEOUT=30

# 大文件较多
MARKITDOWN_TIMEOUT=120
```

### 3. 启用结果缓存

在代码中实现转换结果缓存：

```typescript
const cache = new Map<string, ConversionResult>()

async function convertWithCache(filePath: string) {
  const cacheKey = `${filePath}_${fs.statSync(filePath).mtimeMs}`
  
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)
  }
  
  const result = await markItDownService.convertFile(filePath)
  cache.set(cacheKey, result)
  
  // 10 分钟后清理
  setTimeout(() => cache.delete(cacheKey), 10 * 60 * 1000)
  
  return result
}
```

### 4. 监控资源使用

```bash
# 监控内存使用
docker stats assistant_backend

# 或使用系统工具
top -p $(pgrep -f 'node|python')
```

## 维护指南

### 日常维护

1. **定期清理临时文件**
   ```bash
   find /tmp/markitdown -type f -mmin +60 -delete
   ```

2. **监控转换成功率**
   ```sql
   SELECT 
     DATE_TRUNC('hour', created_at) as hour,
     COUNT(*) as total,
     COUNT(*) FILTER (WHERE status = 'success') as success,
     ROUND(COUNT(*) FILTER (WHERE status = 'success') * 100.0 / COUNT(*), 2) as success_rate
   FROM tool_usage_logs
   WHERE tool_id = (SELECT id FROM tools WHERE name = 'markitdown')
   GROUP BY 1
   ORDER BY 1 DESC
   LIMIT 24;
   ```

3. **更新 MarkItDown**
   ```bash
   cd backend
   source markitdown-venv/bin/activate
   pip install --upgrade markitdown
   ```

### 性能基准测试

运行性能测试脚本：

```bash
cd backend
npx tsx performance-test-markitdown.ts
```

## 总结

MarkItDown 整合提供了强大的文件转换能力，支持 20+ 种格式，具备完善的错误处理和性能优化机制。通过本指南，您可以：

- ✅ 正确配置和部署 MarkItDown
- ✅ 使用 API 进行文件转换
- ✅ 排查常见问题
- ✅ 优化性能以满足需求

如有其他问题，请参考故障排查章节或查看日志获取详细信息。
