#!/bin/bash

# ==============================================
# Docker 服务启动脚本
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

# 检查配置文件
check_config() {
    if [ ! -f "$PROJECT_ROOT/.env" ]; then
        print_error "配置文件不存在: $PROJECT_ROOT/.env"
        print_info "请先运行 install.sh 进行安装"
        exit 1
    fi
    
    if [ ! -f "$PROJECT_ROOT/docker-compose.yml" ]; then
        print_error "Docker Compose 文件不存在"
        exit 1
    fi
}

load_env() {
    set -a
    source "$PROJECT_ROOT/.env"
    set +a
    FRONTEND_PORT="${FRONTEND_PORT:-80}"
    BACKEND_PORT="${BACKEND_PORT:-3005}"
    POSTGRES_USER="${POSTGRES_USER:-postgres}"
}

# 启动服务
start_services() {
    print_info "正在启动服务..."
    
    cd "$PROJECT_ROOT"
    
    # 检查是否使用 Redis
    if grep -q "REDIS_HOST=redis" "$PROJECT_ROOT/.env" 2>/dev/null; then
        print_info "检测到 Redis 配置，启动完整服务栈..."
        $DOCKER_COMPOSE --profile full up -d
    else
        print_info "启动基础服务栈（不含 Redis）..."
        $DOCKER_COMPOSE up -d
    fi
    
    if [ $? -eq 0 ]; then
        print_success "服务启动成功"
    else
        print_error "服务启动失败"
        exit 1
    fi
}

# 等待服务就绪
wait_for_services() {
    print_info "等待服务就绪..."
    
    # 等待 PostgreSQL
    print_info "等待 PostgreSQL 就绪..."
    for i in {1..30}; do
        if $DOCKER_COMPOSE exec -T postgres pg_isready -U "$POSTGRES_USER" &> /dev/null; then
            print_success "PostgreSQL 已就绪"
            break
        fi
        sleep 2
    done
    
    # 等待后端服务
    print_info "等待后端服务就绪..."
    for i in {1..60}; do
        if curl -s "http://localhost:${BACKEND_PORT}/api/health" &> /dev/null; then
            print_success "后端服务已就绪"
            break
        fi
        sleep 2
    done
    
    # 等待前端服务
    print_info "等待前端服务就绪..."
    for i in {1..30}; do
        if curl -s "http://localhost:${FRONTEND_PORT}/health" &> /dev/null; then
            print_success "前端服务已就绪"
            break
        fi
        sleep 2
    done
}

# 显示服务状态
show_status() {
    echo ""
    echo "================================"
    echo "服务状态"
    echo "================================"
    echo ""
    
    cd "$PROJECT_ROOT"
    $DOCKER_COMPOSE ps
    
    echo ""
    echo "================================"
    echo "访问地址"
    echo "================================"
    echo ""
    echo "前端界面: http://localhost:${FRONTEND_PORT}"
    echo "后端 API: http://localhost:${BACKEND_PORT}"
    echo ""
    echo "================================"
    echo "常用命令"
    echo "================================"
    echo ""
    echo "查看日志: $DOCKER_COMPOSE logs -f"
    echo "查看后端日志: $DOCKER_COMPOSE logs -f backend"
    echo "查看前端日志: $DOCKER_COMPOSE logs -f frontend"
    echo "查看数据库日志: $DOCKER_COMPOSE logs -f postgres"
    echo "停止服务: $SCRIPT_DIR/stop.sh"
    echo ""
}

# 主函数
main() {
    echo "================================"
    echo "智能化平台服务启动"
    echo "================================"
    echo ""
    
    # 检查 Docker Compose 命令
    check_docker_compose
    
    # 检查配置
    check_config
    load_env
    
    # 启动服务
    start_services
    
    # 等待服务就绪
    wait_for_services
    
    # 显示状态
    show_status
}

# 运行主函数
main "$@"
