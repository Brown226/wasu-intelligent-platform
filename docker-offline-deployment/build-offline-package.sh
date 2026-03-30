#!/bin/bash

# ==============================================
# 智能化平台 Docker 离线部署包构建脚本
# 在 WSL 或 Linux 开发机上执行
# ==============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 项目路径
PROJECT_ROOT="/mnt/e/智能化平台项目/智能化平台最终版"
DEPLOYMENT_DIR="$PROJECT_ROOT/docker-offline-deployment"
EXPORT_DIR="$DEPLOYMENT_DIR/offline-images"

# 打印信息函数
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_step() {
    echo ""
    echo "================================"
    echo -e "${BLUE}步骤 $1: $2${NC}"
    echo "================================"
    echo ""
}

# 检查 Docker 环境
check_docker() {
    print_step "0" "检查 Docker 环境"
    
    if ! command -v docker &> /dev/null; then
        print_error "Docker 未安装"
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        print_error "Docker 守护进程未运行"
        exit 1
    fi
    
    print_success "Docker 环境正常"
    docker --version
    docker compose version
}

# 步骤 1: 拉取基础镜像
step1_pull_base_images() {
    print_step "1" "拉取基础镜像"
    
    print_info "拉取 PostgreSQL 15..."
    docker pull postgres:15-alpine
    
    print_info "拉取 Redis 7..."
    docker pull redis:7-alpine
    
    print_info "拉取 Nginx..."
    docker pull nginx:1.25-alpine
    
    print_info "拉取 Node.js..."
    docker pull node:20-alpine
    
    print_info "拉取 Python..."
    docker pull python:3.10-slim
    
    print_success "基础镜像拉取完成"
}

# 步骤 2: 构建前端镜像
step2_build_frontend() {
    print_step "2" "构建前端镜像"
    
    # 检查前端镜像是否已存在
    if docker images intelligent-platform-frontend:latest --format "{{.Repository}}:{{.Tag}}" | grep -q "intelligent-platform-frontend:latest"; then
        print_warning "前端镜像已存在，跳过构建"
        return 0
    fi
    
    cd "$PROJECT_ROOT/frontend"
    
    # 复制 Dockerfile 和配置
    cp "$DEPLOYMENT_DIR/frontend/Dockerfile" .
    cp "$DEPLOYMENT_DIR/frontend/nginx.conf" .
    
    print_info "开始构建前端镜像（可能需要几分钟）..."
    docker build -t intelligent-platform-frontend:latest .
    
    print_success "前端镜像构建完成"
}

# 步骤 3: 构建后端镜像
step3_build_backend() {
    print_step "3" "构建后端镜像"
    
    # 检查后端的镜像是否已存在
    if docker images intelligent-platform-backend:latest --format "{{.Repository}}:{{.Tag}}" | grep -q "intelligent-platform-backend:latest"; then
        print_warning "后端镜像已存在，跳过构建"
        return 0
    fi
    
    cd "$PROJECT_ROOT/backend"
    
    # 复制 Dockerfile
    cp "$DEPLOYMENT_DIR/backend/Dockerfile" .
    
    print_info "开始构建后端镜像（可能需要 5-10 分钟）..."
    docker build -t intelligent-platform-backend:latest .
    
    print_success "后端镜像构建完成"
}

# 步骤 4: 导出镜像
step4_export_images() {
    print_step "4" "导出 Docker 镜像"
    
    mkdir -p "$EXPORT_DIR"
    cd "$EXPORT_DIR"
    
    print_info "正在导出所有镜像（文件约 2-3GB，请耐心等待）..."
    
    docker save \
        intelligent-platform-frontend:latest \
        intelligent-platform-backend:latest \
        postgres:15-alpine \
        redis:7-alpine \
        nginx:1.25-alpine \
        -o intelligent-platform-images.tar
    
    # 创建镜像列表
    cat > images-list.txt << 'EOF'
# 智能化平台 Docker 镜像列表
# 导出时间: $(date '+%Y-%m-%d %H:%M:%S')

intelligent-platform-frontend:latest
intelligent-platform-backend:latest
postgres:15-alpine
redis:7-alpine
nginx:1.25-alpine
EOF
    
    # 创建校验和
    sha256sum intelligent-platform-images.tar > intelligent-platform-images.tar.sha256
    
    print_success "镜像导出完成"
    ls -lh intelligent-platform-images.tar
}

# 步骤 5: 创建离线部署包
step5_create_package() {
    print_step "5" "创建离线部署包"
    
    cd "$DEPLOYMENT_DIR"
    
    # 创建部署包目录
    mkdir -p offline-deployment-package
    
    # 复制必要文件
    cp docker-compose.yml offline-deployment-package/
    cp .env.example offline-deployment-package/
    cp -r scripts offline-deployment-package/
    cp -r offline-images offline-deployment-package/
    cp -r init-scripts offline-deployment-package/
    
    # 创建 README
    cat > offline-deployment-package/README.txt << 'EOF'
智能化平台 Docker 离线部署包
================================

目录结构：
- docker-compose.yml      Docker Compose 配置文件
- .env.example           环境变量配置示例
- scripts/               部署脚本目录
  - install.sh          安装脚本
  - start.sh            启动脚本
  - stop.sh             停止脚本
  - backup.sh           备份脚本
- init-scripts/          数据库初始化脚本
  - 01-init-admin.sql   默认管理员账号初始化
- offline-images/        Docker 镜像文件
  - intelligent-platform-images.tar
  - images-list.txt

默认管理员账号：
- 用户名: admin
- 密码: admin123
- 邮箱: admin@company.com
- 说明: 首次启动时自动创建，请及时修改密码

部署步骤：
1. 复制 .env.example 为 .env 并修改配置
2. 运行 ./scripts/install.sh 安装
3. 运行 ./scripts/start.sh 启动服务
4. 使用 admin / admin123 登录系统

详细说明请参考：DOCKER-OFFLINE-DEPLOYMENT-GUIDE.md
EOF
    
    # 打包
    PACKAGE_NAME="intelligent-platform-offline-$(date +%Y%m%d).tar.gz"
    tar -czf "$PACKAGE_NAME" -C offline-deployment-package .
    
    print_success "离线部署包创建完成: $PACKAGE_NAME"
    ls -lh "$PACKAGE_NAME"
}

# 显示完成信息
show_completion() {
    echo ""
    echo "================================"
    echo -e "${GREEN}🎉 离线部署包构建完成！${NC}"
    echo "================================"
    echo ""
    echo "部署包位置: $DEPLOYMENT_DIR/intelligent-platform-offline-$(date +%Y%m%d).tar.gz"
    echo ""
    echo "下一步操作:"
    echo "1. 将部署包传输到目标 Linux 服务器"
    echo "2. 在目标服务器上解压并执行 install.sh"
    echo "3. 配置 .env 文件并启动服务"
    echo ""
    echo "详细说明请参考: DOCKER-OFFLINE-DEPLOYMENT-GUIDE.md"
    echo ""
}

# 主函数
main() {
    echo "================================"
    echo "智能化平台 Docker 离线部署包构建工具"
    echo "================================"
    echo ""
    
    # 检查 Docker
    check_docker
    
    # 执行各步骤
    step1_pull_base_images
    step2_build_frontend
    step3_build_backend
    step4_export_images
    step5_create_package
    
    # 显示完成信息
    show_completion
}

# 运行主函数
main "$@"
