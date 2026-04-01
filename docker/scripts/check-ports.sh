#!/bin/bash
# ==============================================
# Docker 部署端口检测脚本 (Linux/macOS)
# ==============================================
# 功能：部署前检测端口可用性，发现冲突则终止部署
# 用法：./check-ports.sh 或 chmod +x ./check-ports.sh && ./check-ports.sh

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 端口配置
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${SCRIPT_DIR}/../.env"

echo -e "${CYAN}==============================================${NC}"
echo -e "${CYAN}  Docker 部署 - 端口可用性检测${NC}"
echo -e "${CYAN}==============================================${NC}"
echo ""

# 检查 .env 文件
if [ ! -f "$ENV_FILE" ]; then
    echo -e "${RED}[错误] .env 配置文件不存在: $ENV_FILE${NC}"
    exit 1
fi

# 读取端口配置
echo -e "${YELLOW}[1] 读取端口配置...${NC}"

read_env_var() {
    grep "^$1=" "$ENV_FILE" | head -1 | cut -d'=' -f2-
}

POSTGRES_PORT=$(read_env_var "POSTGRES_PORT")
REDIS_PORT=$(read_env_var "REDIS_PORT")
BACKEND_PORT=$(read_env_var "BACKEND_PORT")
FRONTEND_PORT=$(read_env_var "FRONTEND_PORT")
MARKITDOWN_PORT=$(read_env_var "MARKITDOWN_PORT")
MAXKB_PORT=$(read_env_var "MAXKB_PORT")

# 使用默认值
POSTGRES_PORT=${POSTGRES_PORT:-5432}
REDIS_PORT=${REDIS_PORT:-6379}
BACKEND_PORT=${BACKEND_PORT:-3005}
FRONTEND_PORT=${FRONTEND_PORT:-8081}
MARKITDOWN_PORT=${MARKITDOWN_PORT:-8000}
MAXKB_PORT=${MAXKB_PORT:-8080}

echo -e "    PostgreSQL: ${POSTGRES_PORT}"
echo -e "    Redis:      ${REDIS_PORT}"
echo -e "    Backend:    ${BACKEND_PORT}"
echo -e "    Frontend:   ${FRONTEND_PORT}"
echo -e "    MarkItDown: ${MARKITDOWN_PORT}"
echo -e "    MaxKB:      ${MAXKB_PORT}"
echo ""

echo -e "${YELLOW}[2] 检测端口可用性...${NC}"

check_port() {
    local port=$1
    local service=$2

    if command -v nc &> /dev/null; then
        # 使用 nc (netcat)
        if nc -z localhost "$port" 2>/dev/null; then
            echo -e "    ${RED}[冲突] ${service} (端口 ${port}) - 已被占用${NC}"
            return 1
        fi
    elif command -v ss &> /dev/null; then
        # 使用 ss
        if ss -tuln | grep -q ":${port} "; then
            echo -e "    ${RED}[冲突] ${service} (端口 ${port}) - 已被占用${NC}"
            return 1
        fi
    else
        # 使用 /dev/tcp (bash 内置)
        (echo > /dev/tcp/localhost/$port) 2>/dev/null
        if [ $? -eq 0 ]; then
            echo -e "    ${RED}[冲突] ${service} (端口 ${port}) - 已被占用${NC}"
            return 1
        fi
    fi

    echo -e "    ${GREEN}[可用] ${service} (端口 ${port})${NC}"
    return 0
}

conflicts=0

check_port "$POSTGRES_PORT" "PostgreSQL" || ((conflicts++))
check_port "$REDIS_PORT" "Redis" || ((conflicts++))
check_port "$BACKEND_PORT" "Backend API" || ((conflicts++))
check_port "$FRONTEND_PORT" "Frontend" || ((conflicts++))
check_port "$MARKITDOWN_PORT" "MarkItDown" || ((conflicts++))
check_port "$MAXKB_PORT" "MaxKB" || ((conflicts++))

echo ""

# 检测结果
if [ $conflicts -gt 0 ]; then
    echo -e "${RED}==============================================${NC}"
    echo -e "${RED}  [失败] 检测到 ${conflicts} 个端口冲突${NC}"
    echo -e "${RED}==============================================${NC}"
    echo ""
    echo -e "${YELLOW}解决方案:${NC}"
    echo "    1. 停止占用端口的服务"
    echo "    2. 或修改 .env 文件中的端口配置"
    echo "    3. 修改后重新运行本脚本"
    echo ""
    echo -e "${YELLOW}查看占用端口的进程:${NC}"
    echo "    lsof -i :端口号"
    echo "    或: netstat -tulpn | grep :端口号"
    echo ""
    exit 1
else
    echo -e "${GREEN}==============================================${NC}"
    echo -e "${GREEN}  [成功] 所有端口均可正常使用${NC}"
    echo -e "${GREEN}==============================================${NC}"
    echo ""
    echo -e "${YELLOW}下一步操作:${NC}"
    echo "    cd docker"
    echo "    docker-compose up -d"
    echo ""
fi

exit 0
