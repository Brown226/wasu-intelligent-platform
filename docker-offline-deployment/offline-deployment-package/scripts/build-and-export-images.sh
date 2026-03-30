#!/bin/bash

# ==============================================
# Docker 镜像构建和导出脚本
# 用于离线部署环境准备
# ==============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 脚本目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
EXPORT_DIR="$PROJECT_ROOT/offline-images"

# 镜像列表
IMAGES=(
    "intelligent-platform-frontend:latest"
    "intelligent-platform-backend:latest"
    "postgres:15-alpine"
    "redis:7-alpine"
    "nginx:1.25-alpine"
    "node:20-alpine"
)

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

# 检查 Docker 是否安装
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker 未安装，请先安装 Docker"
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        print_error "Docker 守护进程未运行，请启动 Docker"
        exit 1
    fi
    
    print_success "Docker 环境检查通过"
}

# 构建前端镜像
build_frontend() {
    print_info "开始构建前端镜像..."
    
    cd "$PROJECT_ROOT/../frontend"
    
    if [ ! -f "Dockerfile" ]; then
        cp "$PROJECT_ROOT/frontend/Dockerfile" .
        cp "$PROJECT_ROOT/frontend/nginx.conf" .
    fi
    
    docker build -t intelligent-platform-frontend:latest .
    
    if [ $? -eq 0 ]; then
        print_success "前端镜像构建成功"
    else
        print_error "前端镜像构建失败"
        exit 1
    fi
}

# 构建后端镜像
build_backend() {
    print_info "开始构建后端镜像..."
    
    cd "$PROJECT_ROOT/../backend"
    
    if [ ! -f "Dockerfile" ]; then
        cp "$PROJECT_ROOT/backend/Dockerfile" .
    fi
    
    docker build -t intelligent-platform-backend:latest .
    
    if [ $? -eq 0 ]; then
        print_success "后端镜像构建成功"
    else
        print_error "后端镜像构建失败"
        exit 1
    fi
}

# 拉取基础镜像
pull_base_images() {
    print_info "开始拉取基础镜像..."
    
    for image in "${IMAGES[@]:2}"; do
        print_info "拉取镜像: $image"
        docker pull "$image"
        if [ $? -eq 0 ]; then
            print_success "镜像 $image 拉取成功"
        else
            print_error "镜像 $image 拉取失败"
            exit 1
        fi
    done
}

# 导出镜像
export_images() {
    print_info "开始导出镜像..."
    
    # 创建导出目录
    mkdir -p "$EXPORT_DIR"
    
    # 导出所有镜像
    print_info "正在打包所有镜像..."
    
    # 创建镜像列表文件
    echo "# 智能化平台 Docker 镜像列表" > "$EXPORT_DIR/images-list.txt"
    echo "# 导出时间: $(date '+%Y-%m-%d %H:%M:%S')" >> "$EXPORT_DIR/images-list.txt"
    echo "" >> "$EXPORT_DIR/images-list.txt"
    
    for image in "${IMAGES[@]}"; do
        echo "$image" >> "$EXPORT_DIR/images-list.txt"
    done
    
    # 导出为 tar 文件
    docker save "${IMAGES[@]}" -o "$EXPORT_DIR/intelligent-platform-images.tar"
    
    if [ $? -eq 0 ]; then
        print_success "镜像导出成功: $EXPORT_DIR/intelligent-platform-images.tar"
        
        # 计算文件大小
        file_size=$(du -h "$EXPORT_DIR/intelligent-platform-images.tar" | cut -f1)
        print_info "导出文件大小: $file_size"
        
        # 创建校验和
        cd "$EXPORT_DIR"
        sha256sum intelligent-platform-images.tar > intelligent-platform-images.tar.sha256
        print_success "校验和文件已生成"
    else
        print_error "镜像导出失败"
        exit 1
    fi
}

# 创建离线部署包
create_offline_package() {
    print_info "创建离线部署包..."
    
    PACKAGE_DIR="$PROJECT_ROOT/offline-deployment-package"
    mkdir -p "$PACKAGE_DIR"
    
    # 复制必要文件
    cp -r "$PROJECT_ROOT"/*.yml "$PACKAGE_DIR/" 2>/dev/null || true
    cp -r "$PROJECT_ROOT"/*.yaml "$PACKAGE_DIR/" 2>/dev/null || true
    cp "$PROJECT_ROOT/.env.example" "$PACKAGE_DIR/"
    cp -r "$PROJECT_ROOT/scripts" "$PACKAGE_DIR/"
    cp -r "$EXPORT_DIR" "$PACKAGE_DIR/"
    
    # 创建部署说明
    cat > "$PACKAGE_DIR/README.txt" << 'EOF'
智能化平台 Docker 离线部署包
================================

目录结构：
- docker-compose.yml      Docker Compose 配置文件
- .env.example           环境变量配置示例
- scripts/               部署脚本目录
  - install.sh          安装脚本
  - import-images.sh    镜像导入脚本
  - start.sh            启动脚本
  - stop.sh             停止脚本
  - backup.sh           备份脚本
- offline-images/        Docker 镜像文件
  - intelligent-platform-images.tar
  - images-list.txt

部署步骤：
1. 复制 .env.example 为 .env 并修改配置
2. 运行 ./scripts/install.sh 安装
3. 运行 ./scripts/start.sh 启动服务

详细说明请参考：DOCKER-OFFLINE-DEPLOYMENT-GUIDE.md
EOF

    # 打包
    cd "$PROJECT_ROOT"
    tar -czf "intelligent-platform-offline-$(date +%Y%m%d).tar.gz" -C "$PACKAGE_DIR" .
    
    print_success "离线部署包创建成功: intelligent-platform-offline-$(date +%Y%m%d).tar.gz"
}

# 主函数
main() {
    echo "================================"
    echo "Docker 镜像构建和导出工具"
    echo "================================"
    echo ""
    
    # 检查 Docker
    check_docker
    
    # 构建镜像
    build_frontend
    build_backend
    
    # 拉取基础镜像
    pull_base_images
    
    # 导出镜像
    export_images
    
    # 创建离线部署包
    create_offline_package
    
    echo ""
    echo "================================"
    print_success "所有操作完成！"
    echo "================================"
}

# 运行主函数
main "$@"
