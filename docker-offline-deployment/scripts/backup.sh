#!/bin/bash

# ==============================================
# Docker 数据备份脚本
# 智能化平台数据备份与恢复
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

# 备份目录
BACKUP_DIR="$PROJECT_ROOT/data/backup"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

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

# 创建备份目录
create_backup_dir() {
    mkdir -p "$BACKUP_DIR"
    print_success "备份目录: $BACKUP_DIR"
}

# 备份数据库
backup_database() {
    print_info "正在备份数据库..."
    
    cd "$PROJECT_ROOT"
    
    # 获取数据库配置
    DB_USER=$(grep POSTGRES_USER .env | cut -d '=' -f2 || echo "postgres")
    DB_NAME=$(grep POSTGRES_DB .env | cut -d '=' -f2 || echo "assistant_db")
    
    # 创建备份文件名
    BACKUP_FILE="$BACKUP_DIR/db_backup_${TIMESTAMP}.sql"
    
    # 执行备份
    $DOCKER_COMPOSE exec -T postgres pg_dump -U "$DB_USER" -d "$DB_NAME" > "$BACKUP_FILE"
    
    if [ $? -eq 0 ]; then
        # 压缩备份文件
        gzip "$BACKUP_FILE"
        print_success "数据库备份完成: ${BACKUP_FILE}.gz"
        
        # 显示文件大小
        ls -lh "${BACKUP_FILE}.gz"
    else
        print_error "数据库备份失败"
        return 1
    fi
}

# 备份数据卷
backup_volumes() {
    print_info "正在备份数据卷..."
    
    cd "$PROJECT_ROOT"
    
    # 创建数据卷备份目录
    VOLUME_BACKUP_DIR="$BACKUP_DIR/volumes_${TIMESTAMP}"
    mkdir -p "$VOLUME_BACKUP_DIR"
    
    # 备份 PostgreSQL 数据
    print_info "备份 PostgreSQL 数据..."
    $DOCKER_COMPOSE exec -T postgres tar czf - /var/lib/postgresql/data > "$VOLUME_BACKUP_DIR/postgres_data.tar.gz" 2>/dev/null || {
        print_warning "PostgreSQL 数据备份失败，可能容器未运行"
    }
    
    # 备份后端数据
    print_info "备份后端数据..."
    $DOCKER_COMPOSE exec -T backend tar czf - /app/data /app/logs > "$VOLUME_BACKUP_DIR/backend_data.tar.gz" 2>/dev/null || {
        print_warning "后端数据备份失败，可能容器未运行"
    }
    
    # 备份上传文件
    print_info "备份上传文件..."
    $DOCKER_COMPOSE exec -T backend tar czf - /tmp/chat-uploads > "$VOLUME_BACKUP_DIR/uploads.tar.gz" 2>/dev/null || {
        print_warning "上传文件备份失败，可能容器未运行"
    }
    
    print_success "数据卷备份完成: $VOLUME_BACKUP_DIR"
}

# 备份配置文件
backup_config() {
    print_info "正在备份配置文件..."
    
    CONFIG_BACKUP_DIR="$BACKUP_DIR/config_${TIMESTAMP}"
    mkdir -p "$CONFIG_BACKUP_DIR"
    
    # 复制配置文件
    cp "$PROJECT_ROOT/.env" "$CONFIG_BACKUP_DIR/" 2>/dev/null || true
    cp "$PROJECT_ROOT/docker-compose.yml" "$CONFIG_BACKUP_DIR/" 2>/dev/null || true
    
    print_success "配置文件备份完成: $CONFIG_BACKUP_DIR"
}

# 完整备份
full_backup() {
    print_info "开始完整备份..."
    
    create_backup_dir
    backup_database
    backup_volumes
    backup_config
    
    print_success "完整备份完成！"
    print_info "备份文件位置: $BACKUP_DIR"
    
    # 清理旧备份（保留最近 7 天）
    cleanup_old_backups
}

# 清理旧备份
cleanup_old_backups() {
    print_info "清理旧备份文件（保留最近 7 天）..."
    
    # 删除 7 天前的备份
    find "$BACKUP_DIR" -name "db_backup_*.sql.gz" -mtime +7 -delete 2>/dev/null || true
    find "$BACKUP_DIR" -name "volumes_*" -type d -mtime +7 -exec rm -rf {} + 2>/dev/null || true
    find "$BACKUP_DIR" -name "config_*" -type d -mtime +7 -exec rm -rf {} + 2>/dev/null || true
    
    print_success "旧备份清理完成"
}

# 恢复数据库
restore_database() {
    local backup_file=$1
    
    if [ -z "$backup_file" ]; then
        print_error "请指定备份文件路径"
        print_info "用法: $0 restore-db <备份文件路径>"
        exit 1
    fi
    
    if [ ! -f "$backup_file" ]; then
        print_error "备份文件不存在: $backup_file"
        exit 1
    fi
    
    print_warning "此操作将覆盖当前数据库数据！"
    read -p "是否继续? (y/n) " -n 1 -r
    echo
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_info "操作已取消"
        exit 0
    fi
    
    print_info "正在恢复数据库..."
    
    cd "$PROJECT_ROOT"
    
    # 获取数据库配置
    DB_USER=$(grep POSTGRES_USER .env | cut -d '=' -f2 || echo "postgres")
    DB_NAME=$(grep POSTGRES_DB .env | cut -d '=' -f2 || echo "assistant_db")
    
    # 检查是否需要解压
    if [[ "$backup_file" == *.gz ]]; then
        print_info "解压备份文件..."
        gunzip -c "$backup_file" | $DOCKER_COMPOSE exec -T postgres psql -U "$DB_USER" -d "$DB_NAME"
    else
        $DOCKER_COMPOSE exec -T postgres psql -U "$DB_USER" -d "$DB_NAME" < "$backup_file"
    fi
    
    if [ $? -eq 0 ]; then
        print_success "数据库恢复完成"
    else
        print_error "数据库恢复失败"
        exit 1
    fi
}

# 列出备份
list_backups() {
    print_info "可用备份文件:"
    echo ""
    
    if [ -d "$BACKUP_DIR" ]; then
        echo "数据库备份:"
        ls -lht "$BACKUP_DIR"/db_backup_*.sql.gz 2>/dev/null || echo "  无数据库备份"
        echo ""
        
        echo "数据卷备份:"
        ls -lhtd "$BACKUP_DIR"/volumes_* 2>/dev/null || echo "  无数据卷备份"
        echo ""
        
        echo "配置备份:"
        ls -lhtd "$BACKUP_DIR"/config_* 2>/dev/null || echo "  无配置备份"
    else
        print_warning "备份目录不存在"
    fi
}

# 显示帮助
show_help() {
    echo "智能化平台数据备份工具"
    echo ""
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  backup, -b          执行完整备份"
    echo "  backup-db, -d       仅备份数据库"
    echo "  backup-volumes, -v  仅备份数据卷"
    echo "  restore-db <file>   从备份文件恢复数据库"
    echo "  list, -l            列出所有备份"
    echo "  cleanup, -c         清理旧备份"
    echo "  help, -h            显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 backup           执行完整备份"
    echo "  $0 restore-db ./data/backup/db_backup_20240101_120000.sql.gz"
    echo ""
}

# 主函数
main() {
    echo "================================"
    echo "智能化平台数据备份工具"
    echo "================================"
    echo ""
    
    # 检查 Docker Compose 命令
    check_docker_compose
    
    # 解析参数
    case "${1:-backup}" in
        backup|-b)
            full_backup
            ;;
        backup-db|-d)
            create_backup_dir
            backup_database
            ;;
        backup-volumes|-v)
            create_backup_dir
            backup_volumes
            ;;
        restore-db)
            restore_database "$2"
            ;;
        list|-l)
            list_backups
            ;;
        cleanup|-c)
            cleanup_old_backups
            ;;
        help|-h)
            show_help
            ;;
        *)
            print_error "未知选项: $1"
            show_help
            exit 1
            ;;
    esac
}

# 运行主函数
main "$@"
