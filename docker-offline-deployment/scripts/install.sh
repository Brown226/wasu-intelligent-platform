#!/bin/bash

# ==============================================
# Docker 离线部署安装脚本
# 用于在目标服务器上部署智能化平台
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

# 检查系统要求
check_system_requirements() {
    print_info "检查系统要求..."
    
    # 检查操作系统
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        print_success "操作系统: Linux"
    else
        print_error "不支持的操作系统: $OSTYPE"
        exit 1
    fi
    
    # 检查 Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker 未安装"
        print_info "请安装 Docker: https://docs.docker.com/engine/install/"
        exit 1
    fi
    
    # 检查 Docker Compose
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        print_error "Docker Compose 未安装"
        print_info "请安装 Docker Compose: https://docs.docker.com/compose/install/"
        exit 1
    fi
    
    # 检查 Docker 守护进程
    if ! docker info &> /dev/null; then
        print_error "Docker 守护进程未运行"
        print_info "请启动 Docker 服务: sudo systemctl start docker"
        exit 1
    fi
    
    # 检查磁盘空间
    available_space=$(df -BG "$PROJECT_ROOT" | awk 'NR==2 {print $4}' | sed 's/G//')
    if [ "$available_space" -lt 10 ]; then
        print_warning "可用磁盘空间不足 10GB，当前可用: ${available_space}GB"
        read -p "是否继续? (y/n) " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    else
        print_success "磁盘空间检查通过 (可用: ${available_space}GB)"
    fi
    
    # 检查内存
    total_memory=$(free -g | awk '/^Mem:/{print $2}')
    if [ "$total_memory" -lt 4 ]; then
        print_warning "内存不足 4GB，当前: ${total_memory}GB"
        print_warning "建议至少 4GB 内存以获得最佳性能"
    else
        print_success "内存检查通过 (${total_memory}GB)"
    fi
    
    print_success "系统要求检查完成"
}

# 导入 Docker 镜像
import_images() {
    print_info "导入 Docker 镜像..."
    
    IMAGE_FILE="$PROJECT_ROOT/offline-images/intelligent-platform-images.tar"
    
    if [ ! -f "$IMAGE_FILE" ]; then
        print_error "镜像文件不存在: $IMAGE_FILE"
        print_info "请确保离线镜像文件已正确放置"
        exit 1
    fi
    
    # 验证校验和
    if [ -f "$IMAGE_FILE.sha256" ]; then
        print_info "验证镜像文件完整性..."
        cd "$PROJECT_ROOT/offline-images"
        if sha256sum -c intelligent-platform-images.tar.sha256; then
            print_success "镜像文件完整性验证通过"
        else
            print_error "镜像文件完整性验证失败"
            exit 1
        fi
    fi
    
    # 导入镜像
    print_info "正在导入镜像，这可能需要几分钟..."
    docker load -i "$IMAGE_FILE"
    
    if [ $? -eq 0 ]; then
        print_success "镜像导入成功"
        
        # 显示导入的镜像
        print_info "已导入的镜像列表:"
        docker images | grep -E "(intelligent-platform|postgres|redis|nginx|node)" || true
    else
        print_error "镜像导入失败"
        exit 1
    fi
}

# 配置环境变量
setup_environment() {
    print_info "配置环境变量..."
    
    ENV_FILE="$PROJECT_ROOT/.env"
    
    if [ ! -f "$ENV_FILE" ]; then
        if [ -f "$PROJECT_ROOT/.env.example" ]; then
            print_info "创建 .env 文件..."
            cp "$PROJECT_ROOT/.env.example" "$ENV_FILE"
            print_warning "请编辑 $ENV_FILE 文件，修改默认配置（特别是密码）"
            
            # 生成随机密码
            random_password=$(openssl rand -base64 32 2>/dev/null || tr -dc 'a-zA-Z0-9' < /dev/urandom | head -c 32)
            
            # 更新默认密码
            sed -i "s/your_secure_password_here/$random_password/g" "$ENV_FILE"
            sed -i "s/your-super-secret-jwt-key-change-this-in-production/$(openssl rand -base64 64 2>/dev/null || tr -dc 'a-zA-Z0-9' < /dev/urandom | head -c 64)/g" "$ENV_FILE"
            sed -i "s/your-super-secret-api-key-change-this-in-production/$(openssl rand -base64 64 2>/dev/null || tr -dc 'a-zA-Z0-9' < /dev/urandom | head -c 64)/g" "$ENV_FILE"
            
            print_success "已生成随机密码和密钥"
            print_warning "请查看并确认 $ENV_FILE 中的配置"
        else
            print_error "环境配置文件模板不存在"
            exit 1
        fi
    else
        print_info "环境配置文件已存在，跳过创建"
    fi
}

# 创建必要的目录
create_directories() {
    print_info "创建必要的目录..."
    
    # 创建数据目录
    mkdir -p "$PROJECT_ROOT/data/postgres"
    mkdir -p "$PROJECT_ROOT/data/redis"
    mkdir -p "$PROJECT_ROOT/data/logs"
    mkdir -p "$PROJECT_ROOT/data/uploads"
    mkdir -p "$PROJECT_ROOT/data/backup"
    mkdir -p "$PROJECT_ROOT/init-scripts"
    
    print_success "目录创建完成"
}

# 设置权限
set_permissions() {
    print_info "设置文件权限..."
    
    # 设置脚本可执行权限
    chmod +x "$SCRIPT_DIR"/*.sh
    
    # 设置数据目录权限
    chmod -R 755 "$PROJECT_ROOT/data"
    
    print_success "权限设置完成"
}

# 验证安装
verify_installation() {
    print_info "验证安装..."
    
    # 检查必要的文件
    required_files=(
        "docker-compose.yml"
        ".env"
        "offline-images/intelligent-platform-images.tar"
    )
    
    for file in "${required_files[@]}"; do
        if [ ! -f "$PROJECT_ROOT/$file" ]; then
            print_error "必要文件缺失: $file"
            exit 1
        fi
    done
    
    print_success "安装验证通过"
}

# 显示安装信息
show_installation_info() {
    echo ""
    echo "================================"
    echo "安装完成！"
    echo "================================"
    echo ""
    echo "项目目录: $PROJECT_ROOT"
    echo ""
    echo "下一步操作:"
    echo "1. 检查并修改配置: $PROJECT_ROOT/.env"
    echo "2. 启动服务: $SCRIPT_DIR/start.sh"
    echo "3. 查看日志: docker-compose logs -f"
    echo ""
    echo "访问地址:"
    echo "- 前端: http://localhost"
    echo "- 后端 API: http://localhost:3005"
    echo ""
    echo "常用命令:"
    echo "- 启动: $SCRIPT_DIR/start.sh"
    echo "- 停止: $SCRIPT_DIR/stop.sh"
    echo "- 备份: $SCRIPT_DIR/backup.sh"
    echo "- 查看状态: docker-compose ps"
    echo ""
}

# 主函数
main() {
    echo "================================"
    echo "智能化平台 Docker 离线部署"
    echo "安装脚本"
    echo "================================"
    echo ""
    
    # 检查系统要求
    check_system_requirements
    
    # 导入镜像
    import_images
    
    # 配置环境
    setup_environment
    
    # 创建目录
    create_directories
    
    # 设置权限
    set_permissions
    
    # 验证安装
    verify_installation
    
    # 显示安装信息
    show_installation_info
}

# 运行主函数
main "$@"
