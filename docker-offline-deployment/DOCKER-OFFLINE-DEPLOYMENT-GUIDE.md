# 智能化平台 Docker 离线部署指南

## 目录

1. [概述](#概述)
2. [系统要求](#系统要求)
3. [部署包结构](#部署包结构)
4. [准备工作](#准备工作)
5. [部署步骤](#部署步骤)
6. [配置说明](#配置说明)
7. [运维管理](#运维管理)
8. [故障排除](#故障排除)
9. [安全建议](#安全建议)

---

## 概述

本指南描述如何在无互联网连接的 Linux 服务器上部署智能化平台。部署采用 Docker 容器化技术，包含以下组件：

- **前端服务**: React + Vite 应用（Nginx 托管）
- **后端服务**: Node.js + TypeScript API 服务
- **数据库**: PostgreSQL 15
- **缓存服务**: Redis 7（可选）
- **文件转换**: MarkItDown Python 服务

---

## 系统要求

### 硬件要求

| 组件 | 最低配置 | 推荐配置 |
|------|---------|---------|
| CPU | 2 核 | 4 核及以上 |
| 内存 | 4 GB | 8 GB 及以上 |
| 磁盘 | 20 GB | 50 GB 及以上（SSD 推荐） |
| 网络 | 内网访问 | 内网访问 |

### 软件要求

- **操作系统**: Linux (CentOS 7/8, Ubuntu 18.04/20.04/22.04, RHEL 7/8)
- **Docker**: 20.10.0 或更高版本
- **Docker Compose**: 2.0.0 或更高版本

### 端口要求

| 端口 | 服务 | 说明 |
|------|------|------|
| 80 | 前端 Nginx | HTTP 访问 |
| 3005 | 后端 API | 后端服务端口 |
| 5432 | PostgreSQL | 数据库端口（可选外部访问） |
| 6379 | Redis | 缓存服务端口（可选外部访问） |

---

## 部署包结构

### 开发机上的目录结构

```
docker-offline-deployment/
├── docker-compose.yml          # Docker Compose 配置文件（开发环境）
├── .env.example               # 环境变量配置模板
├── frontend/
│   ├── Dockerfile            # 前端镜像构建文件
│   └── nginx.conf            # Nginx 配置文件
├── backend/
│   └── Dockerfile            # 后端镜像构建文件
├── scripts/                   # 构建和导出脚本
│   └── build-and-export-images.sh  # 镜像构建导出脚本（开发机使用）
└── offline-deployment-package/  # ⚠️ 离线部署包（需要传输到服务器）
    ├── docker-compose.yml    # Docker Compose 配置文件（生产环境）
    ├── .env                  # 环境变量配置（安装时自动生成）
    ├── .env.example          # 环境变量配置模板
    ├── README.txt            # 快速部署说明
    ├── init-scripts/         # 数据库初始化脚本
    │   ├── 01-init-schema.sql      # 数据库表结构
    │   ├── 02-init-data.sql        # 基础数据（部门、用户）
    │   └── 03-init-assistants.sql  # 助手数据及权限配置
    ├── offline-images/     # Docker 镜像文件
    │   └── intelligent-platform-images.tar  # 所有镜像的打包文件（约 0.9GB）
    └── scripts/            # 部署脚本
        ├── install.sh      # 安装脚本
        ├── start.sh        # 启动脚本
        ├── stop.sh         # 停止脚本
        └── backup.sh       # 备份脚本
```

### 服务器上的目录结构（安装后）

```
/opt/intelligent-platform/
├── docker-compose.yml       # Docker Compose 配置文件
├── .env                     # 环境变量配置
├── README.txt              # 快速部署说明
├── init-scripts/           # 数据库初始化脚本
├── offline-images/         # Docker 镜像文件
├── scripts/                # 部署脚本
└── data/                   # 数据目录（安装时自动创建）
    ├── postgres/          # PostgreSQL 数据
    ├── redis/             # Redis 数据
    ├── logs/              # 应用日志
    ├── uploads/           # 上传文件
    └── backup/            # 备份文件
```

---

## 准备工作

### 1. 准备部署包（在联网的开发机上执行）

**方式一：使用自动脚本（推荐）**

```bash
# 进入部署目录
cd docker-offline-deployment

# 执行镜像构建和导出脚本
./scripts/build-and-export-images.sh
```

该脚本将：
1. 构建前端和后端 Docker 镜像
2. 拉取必要的基础镜像（PostgreSQL, Redis, Nginx, Node.js）
3. 导出所有镜像到 `offline-deployment-package/offline-images/intelligent-platform-images.tar`
4. 创建完整的离线部署包

**方式二：手动构建（如脚本执行失败）**

```bash
# 1. 构建前端镜像
cd frontend
docker build -t intelligent-platform-frontend:latest .
cd ..

# 2. 构建后端镜像
cd backend
docker build -t intelligent-platform-backend:latest .
cd ..

# 3. 拉取基础镜像
docker pull postgres:15-alpine
docker pull redis:7-alpine
docker pull nginx:1.25-alpine

# 4. 导出所有镜像
cd offline-deployment-package/offline-images
docker save intelligent-platform-frontend:latest \
          intelligent-platform-backend:latest \
          postgres:15-alpine \
          redis:7-alpine \
          nginx:1.25-alpine \
          -o intelligent-platform-images.tar
cd ../../..

# 5. 打包部署包
tar -czf intelligent-platform-offline-$(date +%Y%m%d).tar.gz offline-deployment-package/
```

### 2. 传输部署包到目标服务器

**重要：需要传输的是 `offline-deployment-package` 目录或打包后的压缩文件**

```bash
# 方式一：使用 scp 传输压缩包
scp intelligent-platform-offline-YYYYMMDD.tar.gz user@target-server:/opt/

# 方式二：使用 U 盘、光盘等物理介质传输
# 将 intelligent-platform-offline-YYYYMMDD.tar.gz 文件复制到 U 盘
# 文件大小约 0.3-0.4GB（压缩后）或 0.9GB（未压缩的镜像文件）
```

### 3. 目标服务器准备

```bash
# 安装 Docker（如果尚未安装）
# CentOS/RHEL
sudo yum install -y docker docker-compose

# Ubuntu/Debian
sudo apt-get update
sudo apt-get install -y docker.io docker-compose

# 启动 Docker 服务
sudo systemctl start docker
sudo systemctl enable docker

# 将当前用户添加到 docker 组（可选，避免使用 sudo）
sudo usermod -aG docker $USER
# 重新登录或执行：
newgrp docker
```

---

## 部署步骤

### 步骤 1: 解压部署包

```bash
# 创建部署目录
sudo mkdir -p /opt/intelligent-platform
cd /opt/intelligent-platform

# 解压部署包（从 U 盘或传输的文件）
sudo tar -xzf /path/to/intelligent-platform-offline-YYYYMMDD.tar.gz

# 进入实际部署目录
cd offline-deployment-package

# 设置目录权限
sudo chown -R $USER:$USER .
```

### 步骤 2: 执行安装脚本

```bash
# 进入部署目录（注意：是在 offline-deployment-package 目录中）
cd /opt/intelligent-platform/offline-deployment-package

# 执行安装脚本
./scripts/install.sh
```

安装脚本将自动完成以下操作：
1. 检查系统要求和 Docker 环境
2. 导入 Docker 镜像
3. 创建 `.env` 配置文件（自动生成随机密码）
4. 创建必要的数据目录
5. 设置文件权限

### 步骤 3: 配置环境变量

```bash
# 编辑配置文件
vim /opt/intelligent-platform/.env
```

**必须修改的配置项：**

```bash
# 数据库密码（必须修改！）
POSTGRES_PASSWORD=your_secure_password_here

# JWT 密钥（必须修改！）
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# API 密钥（必须修改！）
API_KEY_SECRET=your-super-secret-api-key-change-this-in-production

# CORS 允许的域名（生产环境必须修改）
CORS_ORIGIN=http://your-domain.com
```

### 步骤 4: 启动服务

```bash
# 启动所有服务
./scripts/start.sh
```

启动脚本将：
1. 检查配置文件
2. 启动所有 Docker 容器
3. 等待服务就绪
4. 显示访问地址和状态

### 步骤 5: 验证部署

```bash
# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 测试访问
curl http://localhost
curl http://localhost:3005/api/health
```

### 步骤 6: 登录系统

**默认管理员账号：**

| 项目 | 值 |
|------|-----|
| **用户名** | `admin` |
| **密码** | `admin123` |
| **邮箱** | `admin@company.com` |
| **部门** | 分公司领导 |

⚠️ **重要提示：**
- 首次登录后请**立即修改密码**
- 管理员默认拥有所有助手的访问权限
- 系统已预置 20 个部门数据
- 系统已预置 16 个一级智能助手

---

## 配置说明

### 环境变量详解

| 变量名 | 说明 | 默认值 | 是否必须修改 |
|--------|------|--------|-------------|
| `POSTGRES_USER` | PostgreSQL 用户名 | postgres | 可选 |
| `POSTGRES_PASSWORD` | PostgreSQL 密码 | - | **必须** |
| `POSTGRES_DB` | PostgreSQL 数据库名 | assistant_db | 可选 |
| `POSTGRES_PORT` | PostgreSQL 映射端口 | 5432 | 可选 |
| `BACKEND_PORT` | 后端映射端口 | 3005 | 可选 |
| `FRONTEND_PORT` | 前端映射端口 | 80 | 可选 |
| `JWT_SECRET` | JWT 签名密钥 | - | **必须** |
| `JWT_EXPIRES_IN` | JWT 过期时间 | 24h | 可选 |
| `CORS_ORIGIN` | 允许的跨域域名 | - | **生产环境必须** |
| `API_KEY_SECRET` | API 密钥 | - | **必须** |
| `REDIS_HOST` | Redis 主机地址 | redis | 可选 |
| `REDIS_PORT` | Redis 端口 | 6379 | 可选 |
| `REDIS_PASSWORD` | Redis 密码 | - | **必须** |
| `RATE_LIMIT_ENABLED` | 是否启用限流 | false | 可选 |
| `MARKITDOWN_API_URL` | MarkItDown 服务地址 | http://markitdown:8000 | 可选 |
| `MARKITDOWN_API_KEY` | MarkItDown 接口密钥 | 空 | 可选 |
| `MARKITDOWN_TIMEOUT` | MarkItDown 超时(ms) | 60000 | 可选 |
| `TZ` | 时区 | Asia/Shanghai | 可选 |

**配置注意事项：**

- ⚠️ **生产环境 CORS 不能使用 `*`**
  - 必须设置为实际访问域名或反向代理地址
  - 支持逗号分隔多个来源
- ✅ **MarkItDown 使用 HTTP 服务模式**
  - 通过 `MARKITDOWN_API_URL` 指向独立转换服务
  - 超时与鉴权分别由 `MARKITDOWN_TIMEOUT`、`MARKITDOWN_API_KEY` 控制

- ✅ **已预置的数据：**
  - 20 个部门（分公司领导、分公司副总工程师、专家委员会等）
  - 16 个一级智能助手（通用智能助手、个性化智能助手等）
  - 管理员账号默认拥有所有助手的访问权限

### Docker Compose 配置

#### 基础部署（不含 Redis）

```bash
# 默认启动 PostgreSQL + 后端 + 前端
docker-compose up -d
```

#### 完整部署（含 Redis）

```bash
# 修改 .env 文件，启用 Redis
REDIS_HOST=redis

# 使用 full profile 启动
docker-compose --profile full up -d
```

#### 仅启动特定服务

```bash
# 仅启动数据库
docker-compose up -d postgres

# 仅启动后端
docker-compose up -d backend

# 仅启动前端
docker-compose up -d frontend
```

---

## 运维管理

### 日常操作

```bash
# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f              # 所有服务
docker-compose logs -f backend      # 仅后端
docker-compose logs -f frontend     # 仅前端
docker-compose logs -f postgres     # 仅数据库

# 重启服务
docker-compose restart
docker-compose restart backend

# 停止服务
./scripts/stop.sh

# 停止并删除数据（危险操作！）
./scripts/stop.sh --clean
```

### 数据备份

```bash
# 执行完整备份（数据库 + 数据卷 + 配置）
./scripts/backup.sh

# 仅备份数据库
./scripts/backup.sh backup-db

# 仅备份数据卷
./scripts/backup.sh backup-volumes

# 列出所有备份
./scripts/backup.sh list

# 恢复数据库
./scripts/backup.sh restore-db ./data/backup/db_backup_YYYYMMDD_HHMMSS.sql.gz

# 清理旧备份（保留最近 7 天）
./scripts/backup.sh cleanup
```

### 监控和日志

```bash
# 实时查看所有日志
docker-compose logs -f --tail=100

# 查看特定时间段的日志
docker-compose logs --since="2024-01-01T00:00:00" --until="2024-01-02T00:00:00"

# 导出日志到文件
docker-compose logs > /tmp/platform-logs-$(date +%Y%m%d).txt

# 查看容器资源使用
docker stats

# 进入容器执行命令
docker-compose exec backend sh
docker-compose exec postgres psql -U postgres -d assistant_db
```

### 升级更新

```bash
# 1. 备份数据
./scripts/backup.sh

# 2. 停止服务
./scripts/stop.sh

# 3. 导入新镜像
docker load -i new-images.tar

# 4. 启动服务
./scripts/start.sh

# 5. 验证升级
curl http://localhost/api/health
```

---

## 故障排除

### 常见问题

#### 1. 服务无法启动

```bash
# 检查日志
docker-compose logs

# 检查端口占用
sudo netstat -tlnp | grep -E '80|3005|5432'

# 检查磁盘空间
df -h

# 检查内存使用
free -h
```

#### 2. 数据库连接失败

```bash
# 检查 PostgreSQL 容器状态
docker-compose ps postgres

# 查看 PostgreSQL 日志
docker-compose logs postgres

# 测试数据库连接
docker-compose exec postgres pg_isready -U postgres

# 重置数据库（会丢失数据！）
docker-compose down -v
docker-compose up -d postgres
```

#### 3. 后端服务崩溃

```bash
# 查看后端日志
docker-compose logs -f backend

# 重启后端服务
docker-compose restart backend

# 检查环境变量配置
cat .env

# 进入后端容器调试
docker-compose exec backend sh
```

#### 4. 前端无法访问

```bash
# 检查前端容器状态
docker-compose ps frontend

# 查看前端日志
docker-compose logs frontend

# 检查 Nginx 配置
docker-compose exec frontend nginx -t

# 重启前端服务
docker-compose restart frontend
```

#### 5. 文件转换失败

⚠️ **注意：MarkItDown 文件转换服务默认已禁用**

```bash
# 检查 MarkItDown 配置
cat .env | grep MARKITDOWN_ENABLED

# 如果需要启用，修改 .env 文件
# MARKITDOWN_ENABLED=true

# 查看后端日志中的文件转换相关错误
docker-compose logs backend | grep -i "convert\|markitdown\|file"
```

**如果确实需要文件转换功能：**
1. 在联网机器上修改后端 Dockerfile，安装 MarkItDown
2. 重新构建后端镜像
3. 导出镜像并打包部署包
4. 传输到服务器重新部署

### 日志分析

```bash
# 搜索错误日志
docker-compose logs | grep -i error
docker-compose logs | grep -i fail
docker-compose logs | grep -i exception

# 查看特定容器的最后 100 行日志
docker-compose logs --tail=100 backend
```

### 重置部署

```bash
# 警告：这将删除所有数据！

# 停止所有服务
docker-compose down

# 删除数据卷
docker-compose down -v

# 删除所有数据目录
sudo rm -rf /opt/intelligent-platform/data

# 重新安装
./scripts/install.sh
./scripts/start.sh
```

---

## 安全建议

### 1. 密码安全

- 生产环境必须修改所有默认密码
- 使用强密码（至少 16 位，包含大小写字母、数字、特殊字符）
- 定期更换密码（建议每 3-6 个月）
- 不要将密码硬编码在代码中

### 2. 网络安全

```bash
# 配置防火墙，仅开放必要端口
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --permanent --add-port=443/tcp  # 如果使用 HTTPS
sudo firewall-cmd --reload

# 禁止外部访问数据库端口（如果不需要）
sudo firewall-cmd --permanent --remove-port=5432/tcp
sudo firewall-cmd --permanent --remove-port=6379/tcp
sudo firewall-cmd --reload
```

### 3. 数据安全

- 定期执行数据备份（建议每日自动备份）
- 将备份文件存储在异地或独立存储设备
- 测试备份恢复流程
- 启用数据库日志审计

### 4. 容器安全

```bash
# 定期更新基础镜像
# 在联网机器上执行：
docker pull postgres:15-alpine
docker pull redis:7-alpine
docker pull nginx:1.25-alpine
docker pull node:20-alpine

# 重新构建并导出镜像
./scripts/build-and-export-images.sh
```

### 5. 访问控制

- 限制对服务器的物理和网络访问
- 使用 VPN 或专线访问管理接口
- 启用操作日志记录
- 定期审查访问日志

---

## 附录

### A. 系统服务配置

创建 systemd 服务（可选）：

```bash
# 创建服务文件
sudo tee /etc/systemd/system/intelligent-platform.service > /dev/null <<EOF
[Unit]
Description=Intelligent Platform Docker Services
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/intelligent-platform
ExecStart=/opt/intelligent-platform/scripts/start.sh
ExecStop=/opt/intelligent-platform/scripts/stop.sh

[Install]
WantedBy=multi-user.target
EOF

# 启用服务
sudo systemctl daemon-reload
sudo systemctl enable intelligent-platform
sudo systemctl start intelligent-platform

# 查看服务状态
sudo systemctl status intelligent-platform
```

### B. 自动备份配置

创建定时任务：

```bash
# 编辑 crontab
crontab -e

# 添加每日备份任务（凌晨 2 点执行）
0 2 * * * /opt/intelligent-platform/scripts/backup.sh >> /var/log/platform-backup.log 2>&1

# 查看定时任务
crontab -l
```

### C. 性能优化

```bash
# 调整 PostgreSQL 配置（根据服务器内存）
# 编辑 docker-compose.yml，添加以下环境变量：

services:
  postgres:
    environment:
      POSTGRES_INITDB_ARGS: "--encoding=UTF-8 --locale=en_US.UTF-8"
    command: >
      postgres
      -c shared_buffers=2GB
      -c effective_cache_size=6GB
      -c maintenance_work_mem=512MB
      -c max_connections=200
```

### D. 联系支持

如遇到无法解决的问题，请收集以下信息：

1. 系统信息：`uname -a`, `cat /etc/os-release`
2. Docker 版本：`docker version`, `docker-compose version`
3. 服务状态：`docker-compose ps`
4. 错误日志：`docker-compose logs > logs.txt`
5. 系统资源：`free -h`, `df -h`, `docker system df`

---

**文档版本**: 1.0  
**最后更新**: 2024年  
**作者**: 智能化平台开发团队
