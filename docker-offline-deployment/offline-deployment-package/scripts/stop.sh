#!/bin/bash

# ==============================================
# Docker 服务停止脚本
# 智能化平台服务管理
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

# 检查 Docker Compose 命令
check_docker_compose() {
    if command -v docker-compose &> /dev/null; then
        DOCKER_COMPOSE="docker-compose"
    elif docker compose version &> /dev/null; then
        DOCKER_COMPOSE="docker compose"
    else
        print_error "未找到 Docker Compose 命令"
        exit 1
    fi
}

# 停止服务
stop_services() {
    print_info "正在停止服务..."
    
    cd "$PROJECT_ROOT"
    
    # 停止所有服务
    $DOCKER_COMPOSE down
    
    if [ $? -eq 0 ]; then
        print_success "服务已停止"
    else
        print_error "停止服务失败"
        exit 1
    fi
}

# 停止并删除数据卷
stop_and_clean() {
    print_warning "此操作将停止服务并删除所有数据！"
    read -p "是否继续? (y/n) " -n 1 -r
    echo
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_info "正在停止服务并清理数据..."
        
        cd "$PROJECT_ROOT"
        $DOCKER_COMPOSE down -v
        
        if [ $? -eq 0 ]; then
            print_success "服务和数据已清理"
        else
            print_error "清理失败"
            exit 1
        fi
    else
        print_info "操作已取消"
    fi
}

# 主函数
main() {
    echo "================================"
    echo "智能化平台服务停止"
    echo "================================"
    echo ""
    
    # 检查 Docker Compose 命令
    check_docker_compose
    
    # 检查参数
    if [ "$1" == "--clean" ] || [ "$1" == "-c" ]; then
        stop_and_clean
    else
        stop_services
    fi
    
    echo ""
    echo "================================"
    echo "操作完成"
    echo "================================"
    echo ""
}

# 运行主函数
main "$@"
