# 离线 Docker 部署方案

## 📋 部署场景说明

**目标场景**: 将华数智能平台部署在公司内网服务器上，支持多用户通过 IP 地址访问。

**部署架构**:
```
公司内网服务器 (Docker 主机)
├── 智能平台前端 (Nginx)
├── 智能平台后端 (Node.js)
├── PostgreSQL 数据库
├── Redis 缓存
├── MarkItDown 服务 (文档转换)
└── (可选) Dify/MaxKB/RagFlow AI 平台
```

---

## ✅ 部署后可访问性验证

### 问题 1: 其他人员通过 IP 地址访问是否正常？

**答案**: ✅ **正常**，但需要以下配置：

#### 1. 网络配置要求

**服务器端配置**:
```bash
# 1. 确保服务器防火墙开放端口
# Windows 防火墙（管理员 PowerShell）
netsh advfirewall firewall add rule name="智能平台前端" dir=in action=allow protocol=TCP localport=80
netsh advfirewall firewall add rule name="智能平台后端" dir=in action=allow protocol=TCP localport=3005
netsh advfirewall firewall add rule name="PostgreSQL 数据库" dir=in action=allow protocol=TCP localport=5432

# Linux 防火墙 (firewalld)
firewall-cmd --permanent --add-port=80/tcp
firewall-cmd --permanent --add-port=3005/tcp
firewall-cmd --permanent --add-port=5432/tcp
firewall-cmd --reload
```

**客户端访问**:
```
http://服务器IP地址/           # 前端访问
http://服务器IP地址:3005/      # 后端 API（通常不直接访问）
```

#### 2. 环境变量配置

创建 `.env` 文件（重要！）:

```bash
# 服务器地址配置
SERVER_HOST=192.168.1.100        # 替换为实际服务器 IP
FRONTEND_PORT=80
BACKEND_PORT=3005
POSTGRES_PORT=5432
REDIS_PORT=6379

# 数据库配置
POSTGRES_USER=postgres
POSTGRES_PASSWORD=你的强密码
POSTGRES_DB=assistant_db

# JWT 配置（必须修改）
JWT_SECRET=你的强随机字符串_至少 32 位
JWT_EXPIRES_IN=24h

# API 密钥（必须修改）
API_KEY_SECRET=你的强随机字符串_至少 32 位

# CORS 配置（重要！允许内网访问）
CORS_ORIGIN=http://192.168.1.100  # 替换为服务器 IP

# Redis 配置
REDIS_PASSWORD=你的强密码

# Dify 配置（如果使用）
DIFY_API_HOST=192.168.1.100
DIFY_SECRET_KEY=你的强随机字符串
```

#### 3. 多用户访问验证

**场景测试**:

| 用户 | IP 地址 | 访问方式 | 是否正常 |
|------|---------|---------|---------|
| 管理员 | 192.168.1.100 | http://localhost/ | ✅ 正常 |
| 用户 A | 192.168.1.50 | http://192.168.1.100/ | ✅ 正常 |
| 用户 B | 192.168.1.60 | http://192.168.1.100/ | ✅ 正常 |
| 用户 C | 192.168.2.100 | http://192.168.1.100/ | ✅ 正常（同网段） |

**前提条件**:
- ✅ 服务器和客户端在同一内网或路由可达
- ✅ 防火墙已开放相应端口
- ✅ Docker 容器网络配置正确

---

## 🚀 离线部署步骤

### 第一阶段：准备阶段（在有网络的环境）

#### 步骤 1: 构建 Docker 镜像

```bash
# 进入项目根目录
cd e:\智能化平台项目\智能化平台最终版

# 1. 构建前端镜像
cd frontend
docker build -t assistant-frontend:latest .
cd ..

# 2. 构建后端镜像
cd backend
docker build -t assistant-backend:latest .
cd ..

# 3. 准备 PostgreSQL 数据镜像（如果还没有）
# 使用已有的 postgres_with_data:latest 镜像

# 4. 验证镜像
docker images | Select-String "assistant"
```

#### 步骤 2: 保存 Docker 镜像

```bash
# 创建镜像保存目录
mkdir docker-images

# 保存所有需要的镜像
docker save -o docker-images/assistant-frontend.tar assistant-frontend:latest
docker save -o docker-images/assistant-backend.tar assistant-backend:latest
docker save -o docker-images/postgres_with_data.tar postgres_with_data:latest
docker save -o docker-images/redis.tar redis:7-alpine

# 如果需要 MarkItDown
docker save -o docker-images/markitdown.tar markitdown-offline-service:latest

# 如果需要 Dify（可选）
docker save -o docker-images/dify-api.tar langgenius/dify-api:0.6.0
docker save -o docker-images/dify-web.tar langgenius/dify-web:0.6.0

# 压缩镜像文件（可选，减小体积）
cd docker-images
7z a -t7z docker-images.7z *.tar
```

#### 步骤 3: 准备部署包

```bash
# 创建部署目录
mkdir deployment-package

# 复制必要文件
cp docker-compose.yml deployment-package/
cp .env.example deployment-package/.env
cp -r database deployment-package/
cp -r scripts deployment-package/
cp docker-images deployment-package/

# 复制部署文档
cp DEPLOYMENT.md deployment-package/README.md

# 压缩部署包
7z a -t7z 智能化平台离线部署包.7z deployment-package/
```

---

### 第二阶段：部署阶段（在内网服务器）

#### 步骤 1: 传输部署包

```bash
# 方法 1: 使用 U 盘或移动硬盘
# 直接复制 智能化平台离线部署包.7z 到服务器

# 方法 2: 使用内网文件共享
# 从共享路径复制到服务器
```

#### 步骤 2: 解压部署包

```bash
# 在服务器上解压
cd E:\部署目录
7z x 智能化平台离线部署包.7z

# 进入部署目录
cd deployment-package
```

#### 步骤 3: 加载 Docker 镜像

```bash
# 解压镜像文件（如果压缩了）
cd docker-images
7z x docker-images.7z

# 加载所有镜像
docker load -i assistant-frontend.tar
docker load -i assistant-backend.tar
docker load -i postgres_with_data.tar
docker load -i redis.tar
docker load -i markitdown.tar

# 验证镜像
docker images | Select-String "assistant"
```

#### 步骤 4: 配置环境变量

```bash
# 编辑 .env 文件
notepad .env

# 修改以下关键配置：
# SERVER_HOST=服务器实际IP
# POSTGRES_PASSWORD=强密码
# JWT_SECRET=强随机字符串
# API_KEY_SECRET=强随机字符串
# CORS_ORIGIN=http://服务器IP
```

#### 步骤 5: 启动服务

```bash
# 启动所有服务
docker-compose up -d

# 查看启动日志
docker-compose logs -f

# 检查服务状态
docker-compose ps
```

#### 步骤 6: 验证服务

```bash
# 1. 检查前端
curl http://localhost/

# 2. 检查后端
curl http://localhost:3005/api/health

# 3. 检查数据库
docker-compose exec postgres psql -U postgres -c "SELECT version();"

# 4. 检查 Redis
docker-compose exec redis redis-cli -a redis_password ping
```

---

## 🔧 配置优化建议

### 1. 多用户并发优化

**修改 `docker-compose.yml`**:

```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '8'      # 增加到 8 核
          memory: 8G     # 增加到 8GB
        reservations:
          cpus: '4'
          memory: 4G
  
  postgres:
    deploy:
      resources:
        limits:
          cpus: '4'
          memory: 4G
        reservations:
          cpus: '2'
          memory: 2G
```

### 2. 数据库性能优化

**创建 `database/postgres.conf`**:

```conf
# 连接数
max_connections = 200

# 内存配置
shared_buffers = 1GB
effective_cache_size = 3GB
work_mem = 16MB

# WAL 配置
wal_buffers = 16MB
checkpoint_completion_target = 0.9

# 日志
log_min_duration_statement = 1000
```

**挂载配置**:

```yaml
services:
  postgres:
    volumes:
      - ./database/postgres.conf:/etc/postgresql/postgresql.conf
    command: -c 'config_file=/etc/postgresql/postgresql.conf'
```

### 3. 后端性能优化

**创建 `backend/.env.production`**:

```bash
# 集群模式
CLUSTER=true
CLUSTER_WORKERS=4

# 数据库连接池
DB_POOL_MIN=5
DB_POOL_MAX=20

# 缓存优化
CACHE_TTL=3600
CACHE_MAX=1000

# 日志级别
LOG_LEVEL=warn
```

---

## 🔒 安全加固建议

### 1. 修改默认密码

```bash
# 在.env 文件中修改所有密码
POSTGRES_PASSWORD=使用强密码生成器
REDIS_PASSWORD=使用强密码生成器
JWT_SECRET=使用强密码生成器_至少 32 位
API_KEY_SECRET=使用强密码生成器_至少 32 位
```

### 2. 配置 HTTPS（推荐）

**使用 Nginx 反向代理**:

```nginx
server {
    listen 443 ssl;
    server_name 192.168.1.100;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    location / {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 3. 限制访问 IP（可选）

```nginx
# 只允许特定网段访问
allow 192.168.1.0/24;
deny all;
```

---

## 📊 监控和维护

### 1. 服务监控

**创建 `scripts/monitor.ps1`**:

```powershell
# 检查服务状态
$services = @("assistant_db", "assistant_backend", "assistant_frontend", "assistant_redis")

foreach ($service in $services) {
    $status = docker inspect --format='{{.State.Status}}' $service
    if ($status -ne "running") {
        Write-Host "警告：$service 未运行！" -ForegroundColor Red
        docker start $service
    }
}

# 检查磁盘空间
$diskUsage = docker system df
Write-Host $diskUsage
```

### 2. 日志管理

**配置日志轮转**:

```yaml
services:
  backend:
    logging:
      driver: "local"
      options:
        max-size: "100m"
        max-file: "5"
```

### 3. 定期备份

**创建 `scripts/backup.ps1`**:

```powershell
$backupDir = "E:\数据库备份"
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"

# 备份数据库
docker-compose exec -T postgres pg_dump -U postgres assistant_db > "$backupDir/backup_$timestamp.sql"

# 压缩备份
7z a "$backupDir/backup_$timestamp.7z" "$backupDir/backup_$timestamp.sql"

# 删除旧备份（保留 30 天）
Get-ChildItem $backupDir -Filter "backup_*.7z" | 
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | 
    Remove-Item
```

---

## ❓ 常见问题解答

### Q1: 用户访问时提示"无法连接到服务器"？

**解决方案**:
1. 检查服务器防火墙是否开放端口
2. 检查 Docker 容器是否正常运行：`docker-compose ps`
3. 检查网络连接：`ping 服务器 IP`
4. 检查 CORS 配置是否正确

### Q2: 多用户同时访问时响应慢？

**解决方案**:
1. 增加后端容器资源限制（CPU、内存）
2. 优化数据库连接池配置
3. 启用 Redis 缓存
4. 考虑增加后端实例数量（负载均衡）

### Q3: 数据库连接数过多？

**解决方案**:
1. 调整 `max_connections` 参数
2. 使用连接池（PgBouncer）
3. 优化代码中的数据库连接管理

### Q4: 如何升级到新版本？

**升级步骤**:
```bash
# 1. 备份当前数据
docker-compose exec postgres pg_dump -U postgres assistant_db > backup.sql

# 2. 停止服务
docker-compose down

# 3. 加载新镜像
docker load -i assistant-backend-new.tar
docker load -i assistant-frontend-new.tar

# 4. 更新服务
docker-compose up -d --force-recreate backend frontend

# 5. 验证
docker-compose logs -f
```

---

## 📋 部署检查清单

### 部署前检查
- [ ] Docker 和 Docker Compose 已安装
- [ ] 服务器防火墙已配置
- [ .env 文件已正确配置
- [ ] 所有密码已修改为强密码
- [ ] 已加载所有 Docker 镜像

### 部署后验证
- [ ] 前端可访问：`http://服务器IP/`
- [ ] 后端健康检查通过：`http://服务器IP:3005/api/health`
- [ ] 数据库连接正常
- [ ] Redis 连接正常
- [ ] 多用户访问测试通过
- [ ] 文件上传功能测试通过
- [ ] AI 对话功能测试通过

### 安全加固
- [ ] 所有默认密码已修改
- [ ] 防火墙只开放必要端口
- [ ] 配置了日志轮转
- [ ] 配置了定期备份
- [ ] 配置了监控告警（可选）

---

## 🎯 总结

### ✅ 部署后可访问性

**是的，部署后其他人员通过 IP 地址访问是正常的！**

**访问方式**:
```
http://服务器IP地址/
```

**前提条件**:
1. ✅ 服务器防火墙开放 80 端口
2. ✅ `.env` 文件中配置了正确的 `SERVER_HOST` 和 `CORS_ORIGIN`
3. ✅ 客户端和服务器网络可达
4. ✅ Docker 容器正常运行

### 📊 性能预估

| 用户数 | CPU 需求 | 内存需求 | 响应时间 |
|--------|---------|---------|---------|
| 10 人以下 | 4 核 | 8GB | < 1 秒 |
| 50 人以下 | 8 核 | 16GB | < 2 秒 |
| 100 人以下 | 16 核 | 32GB | < 3 秒 |

### 🛠️ 下一步建议

1. **性能测试**: 使用 Apache Bench 或 wrk 进行压力测试
2. **监控部署**: 部署 Prometheus + Grafana 监控
3. **备份策略**: 配置自动备份到 NAS 或云存储
4. **文档完善**: 编写用户操作手册和管理员手册

---

**文档更新时间**: 2026-03-05  
**适用版本**: 华数智能平台 v1.0  
**部署环境**: Windows Server / Linux  
**Docker 版本**: Docker 20.10+, Docker Compose 1.29+
