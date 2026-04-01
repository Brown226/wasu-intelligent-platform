#!/bin/bash
# ==============================================
# 功能更新脚本
# ==============================================
# 功能：更新前后端镜像，同时保留数据库数据
# 用法：./update.sh

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_DIR="${SCRIPT_DIR}/../data/postgres-backup"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo -e "${CYAN}==============================================${NC}"
echo -e "${CYAN}  功能更新脚本${NC}"
echo -e "${CYAN}==============================================${NC}"
echo ""

# 1. 备份数据库
echo -e "${YELLOW}[1] 备份数据库...${NC}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="pre_update_backup_${TIMESTAMP}.dump"

docker exec assistant_db pg_dump -U postgres -d assistant_db -Fc -b -v -f /tmp/${BACKUP_FILE}
docker cp assistant_db:/tmp/${BACKUP_FILE} ${BACKUP_DIR}/${BACKUP_FILE}

echo -e "${GREEN}[完成] 数据库已备份: ${BACKUP_DIR}/${BACKUP_FILE}${NC}"
echo ""

# 2. 构建新镜像
echo -e "${YELLOW}[2] 构建新镜像...${NC}"
echo "构建后端镜像..."
docker build -t assistant-backend:latest -f ${PROJECT_DIR}/backend/Dockerfile ${PROJECT_DIR}/backend

echo "构建前端镜像..."
docker build -t assistant-frontend:latest -f ${PROJECT_DIR}/frontend/Dockerfile ${PROJECT_DIR}/frontend

echo -e "${GREEN}[完成] 镜像构建完成${NC}"
echo ""

# 3. 重启服务
echo -e "${YELLOW}[3] 重启服务...${NC}"
cd ${SCRIPT_DIR}
docker compose down
docker compose up -d

echo ""
echo -e "${GREEN}==============================================${NC}"
echo -e "${GREEN}  更新完成！${NC}"
echo -e "${GREEN}==============================================${NC}"
echo ""
echo -e "${YELLOW}检查服务状态：${NC}"
docker compose ps
echo ""

# 4. 验证
echo -e "${YELLOW}验证后端健康状态：${NC}"
sleep 5
curl -s http://localhost:3005/api/health || echo -e "${RED}后端健康检查失败${NC}"

echo ""
echo -e "${YELLOW}如需回滚数据库，执行：${NC}"
echo "docker exec -i assistant_db pg_restore -U postgres -d assistant_db -c ${BACKUP_DIR}/${BACKUP_FILE}"
