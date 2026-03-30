# Docker 离线镜像部署包

## 镜像信息

### 镜像文件列表

| 镜像文件 | 文件大小 | 镜像名称 | 用途 |
|---------|---------|---------|------|
| assistant-backend-latest.tar | 180.04 MB | assistant-backend:latest | 后端服务 |
| assistant-frontend-latest.tar | 62.16 MB | assistant-frontend:latest | 前端服务 |
| postgres_with_data_latest.tar | 336.91 MB | postgres_with_data:latest | PostgreSQL数据库(含数据) |
| markitdown-offline-service.tar | 979.33 MB | markitdown-offline-service:latest | 文档转换服务 |
| postgres_15-alpine.tar | 263.80 MB | postgres:15-alpine | PostgreSQL基础镜像 |
| node_20-alpine.tar | 130.76 MB | node:20-alpine | Node.js基础镜像 |
| nginx_1.25-alpine.tar | 47.83 MB | nginx:1.25-alpine | Nginx基础镜像 |
| redis_7-alpine.tar | 40.28 MB | redis:7-alpine | Redis基础镜像 |

**导出时间**: 2025-12-31
**总大小**: 约 2.05 GB

## 快速部署指南

### 1. 加载所有镜像

在目标机器上，使用以下命令加载所有镜像：

```bash
# 加载基础镜像
docker load -i postgres_15-alpine.tar
docker load -i node_20-alpine.tar
docker load -i nginx_1.25-alpine.tar
docker load -i redis_7-alpine.tar

# 加载应用镜像
docker load -i assistant-backend-latest.tar
docker load -i assistant-frontend-latest.tar
docker load -i postgres_with_data_latest.tar
docker load -i markitdown-offline-service.tar
```

### 2. 启动服务

使用docker-compose启动所有服务：

```bash
docker-compose up -d
```

### 3. 验证服务

```bash
# 查看所有容器状态
docker-compose ps

# 查看服务日志
docker-compose logs -f

# 测试健康检查
curl http://localhost:8000/health
```

## 服务访问

- **前端界面**: http://localhost:80
- **后端API**: http://localhost:3000
- **MarkItDown服务**: http://localhost:8000
- **MarkItDown API文档**: http://localhost:8000/docs
- **MarkItDown健康检查**: http://localhost:8000/health
- **数据库**: localhost:5432
- **Redis**: localhost:6379

## 支持的功能

### 文档转换 (MarkItDown服务)
- PDF/Word/Excel/PPTX 转 Markdown
- Markdown 转 Word/Excel/PPTX/CSV

### AI集成
- 文档智能问答
- AI内容生成
- 内容优化

### PPT生成
- PPT生成与管理
- 模板管理
- 进度追踪

## 常用命令

```bash
# 查看所有容器状态
docker-compose ps

# 查看服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f markitdown_service

# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart backend
docker-compose restart frontend
docker-compose restart markitdown_service

# 停止所有服务
docker-compose stop

# 启动所有服务
docker-compose start

# 停止并删除所有容器
docker-compose down

# 停止并删除所有容器和数据卷
docker-compose down -v
```

## 系统要求

- Docker 20.10.0+
- Docker Compose 2.0.0+
- 8GB+ 可用内存
- 5GB+ 可用磁盘空间（所有镜像总大小约2.05GB）
- 支持的操作系统: Linux, Windows, macOS

## 测试示例

### 测试文档转换

```bash
# 转换文档为Markdown
curl -X POST http://localhost:8000/convert \
  -F "file=@test.docx" \
  -o output.md

# Markdown转Word
curl -X POST http://localhost:8000/reverse-convert \
  -F "file=@output.md" \
  -F "output_format=docx" \
  -o output.docx
```

### 测试健康检查

```bash
curl http://localhost:8000/health
```

## 注意事项

1. 所有镜像已包含所有必需的依赖，无需额外安装
2. 默认端口配置：
   - 前端: 80
   - 后端: 3000
   - MarkItDown: 8000
   - PostgreSQL: 5432
   - Redis: 6379
3. 如需修改端口，请编辑 docker-compose.yml 文件
4. postgres_with_data 镜像已包含初始数据，首次启动会自动加载
5. 建议在生产环境中配置环境变量文件 (.env)

## 环境变量配置

创建 `.env` 文件并配置以下变量：

```bash
# 数据库配置
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password
POSTGRES_DB=assistant_db

# Redis配置
REDIS_PASSWORD=your_redis_password

# 后端配置
BACKEND_PORT=3000
CORS_ORIGIN=*

# 前端配置
FRONTEND_PORT=80

# MarkItDown配置
MARKITDOWN_PORT=8000
```

## 故障排查

### 容器无法启动
```bash
# 查看所有容器状态
docker-compose ps

# 查看特定服务日志
docker-compose logs backend
docker-compose logs frontend
docker-compose logs markitdown_service
```

### 端口冲突
修改 docker-compose.yml 中的端口映射，例如：
```yaml
services:
  markitdown_service:
    ports:
      - "8001:8000"  # 将外部端口改为8001
```

### 镜像加载失败
确保tar文件完整：
```bash
# 检查tar文件内容
tar -tf markitdown-offline-service.tar | head

# 验证文件完整性
docker load -i markitdown-offline-service.tar
```

### 数据库连接失败
检查数据库容器状态：
```bash
docker-compose logs postgres
```

### 服务健康检查失败
```bash
# 检查MarkItDown服务
curl http://localhost:8000/health

# 检查后端服务
curl http://localhost:3000/health
```

## 版本信息

### 应用服务
- **后端服务**: assistant-backend:latest
- **前端服务**: assistant-frontend:latest
- **MarkItDown服务**: markitdown-offline-service:latest (版本: 2.1.0-NEW)
- **数据库**: postgres_with_data:latest (PostgreSQL 15)
- **Redis**: redis:7-alpine

### 基础镜像
- **PostgreSQL**: postgres:15-alpine
- **Node.js**: node:20-alpine
- **Nginx**: nginx:1.25-alpine
- **Redis**: redis:7-alpine

**更新日期**: 2025-12-31

## 技术支持

如有问题，请查看容器日志或联系技术支持。
