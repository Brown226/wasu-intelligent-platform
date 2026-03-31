# 端口配置指南

## 概述

本文档说明智能化平台项目中所有端口的配置方法、默认值及修改建议。

---

## 1. 端口配置总览

| 服务 | 对外端口 | 内部端口 | 环境变量 | 说明 |
|------|----------|----------|----------|------|
| PostgreSQL | 5432 | 5432 | `POSTGRES_PORT` | 数据库服务 |
| Redis | 6379 | 6379 | `REDIS_PORT` | 缓存服务 |
| Backend API | 3005 | 3005 | `BACKEND_PORT` | 后端 API 服务 |
| Frontend | 8081 | 80 | `FRONTEND_PORT` | 前端 Web 服务 |
| MarkItDown | 8000 | 8000 | `MARKITDOWN_PORT` | 文档转换服务 |
| MaxKB | 8080 | 8080 | `MAXKB_PORT` | AI 平台（可选） |

---

## 2. 修改端口的方法

### 2.1 修改 docker/.env 文件

所有端口配置集中在 `docker/.env` 文件中：

```env
# 只需修改这些对外端口
POSTGRES_PORT=5432      # PostgreSQL 数据库
REDIS_PORT=6379         # Redis 缓存
BACKEND_PORT=3005        # 后端 API
FRONTEND_PORT=8081       # 前端 Web
MARKITDOWN_PORT=8000     # MarkItDown 文档转换
MAXKB_PORT=8080          # MaxKB AI 平台
```

### 2.2 验证配置

修改后运行端口检测脚本验证：

```powershell
cd docker
.\scripts\check-ports.ps1
```

---

## 3. 端口修改示例

### 示例 1：避免 8080 端口冲突

服务器上 8080 被占用，改为 8088：

```env
FRONTEND_PORT=8088
```

### 示例 2：开发环境使用非标准端口

```env
BACKEND_PORT=3006
FRONTEND_PORT=5173
POSTGRES_PORT=5433
REDIS_PORT=6380
```

---

## 4. 端口分配建议

### 4.1 基础服务（1024-9999）

| 端口范围 | 建议用途 |
|----------|----------|
| 5432 | PostgreSQL |
| 6379 | Redis |
| 27017 | MongoDB |

### 4.2 应用服务（3000-3999）

| 端口范围 | 建议用途 |
|----------|----------|
| 3000-3009 | 后端 API |
| 3010-3099 | 备用 |

### 4.3 前端服务（5000-5999）

| 端口范围 | 建议用途 |
|----------|----------|
| 5173 | Vite 开发服务器 |
| 8080-8099 | 生产前端 |

### 4.4 AI 服务（8000-9999）

| 端口范围 | 建议用途 |
|----------|----------|
| 8000 | MarkItDown |
| 8080 | MaxKB |
| 9380 | RagFlow |

---

## 5. 常见问题

### Q1: 修改端口后需要重新构建镜像吗？

**不需要**。Docker Compose 使用环境变量动态配置，修改 `.env` 文件后只需重启容器：

```bash
docker-compose down
docker-compose up -d
```

### Q2: 端口冲突怎么办？

运行检测脚本：
```powershell
.\scripts\check-ports.ps1 -AutoFix  # 自动终止占用端口的进程
```

或手动查找占用端口的进程：
```bash
netstat -ano | findstr :端口号
```

### Q3: 如何同时运行开发环境和 Docker 环境？

确保端口不冲突，例如开发环境使用：
```env
BACKEND_PORT=3005      # 开发
FRONTEND_PORT=5173     # 开发
```

Docker 环境使用：
```env
BACKEND_PORT=3006      # Docker
FRONTEND_PORT=8081     # Docker
```

### Q4: MaxKB 连接失败？

检查 `docker/.env` 中的配置：
```env
MAXKB_API_HOST=maxkb
MAXKB_API_PORT=8080
```

---

## 6. 环境变量详解

### 6.1 基础配置

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `POSTGRES_PORT` | 5432 | PostgreSQL 对外端口 |
| `REDIS_PORT` | 6379 | Redis 对外端口 |
| `POSTGRES_USER` | postgres | 数据库用户名 |
| `POSTGRES_PASSWORD` | 123456 | 数据库密码 |

### 6.2 应用配置

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `BACKEND_PORT` | 3005 | 后端 API 对外端口 |
| `BACKEND_INTERNAL_PORT` | 3005 | 后端容器内部端口 |
| `FRONTEND_PORT` | 8081 | 前端对外端口 |
| `FRONTEND_INTERNAL_PORT` | 80 | 前端容器内部端口 |

### 6.3 AI 服务配置

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `MARKITDOWN_PORT` | 8000 | MarkItDown 端口 |
| `MARKITDOWN_API_URL` | http://markitdown_service:8000 | 容器内访问地址 |
| `MAXKB_PORT` | 8080 | MaxKB 端口 |
| `MAXKB_API_HOST` | maxkb | MaxKB 容器内主机名 |

---

## 7. 防火墙配置

部署前确保以下端口已开放：

```bash
# Linux (ufw)
ufw allow 5432/tcp  # PostgreSQL
ufw allow 6379/tcp  # Redis
ufw allow 3005/tcp  # Backend API
ufw allow 8081/tcp  # Frontend

# Windows (PowerShell)
New-NetFirewallRule -DisplayName "Backend API" -Direction Inbound -Port 3005 -Protocol TCP -Action Allow
```

---

## 8. 部署检查清单

- [ ] 确认所有端口未被占用
- [ ] 确认防火墙已开放必要端口
- [ ] 确认 CORS 配置与前端端口匹配
- [ ] 确认 AI 服务内网地址正确
- [ ] 运行 `check-ports.ps1` 验证
