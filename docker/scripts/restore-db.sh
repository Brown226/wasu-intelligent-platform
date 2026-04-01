#!/bin/bash
# ==============================================
# 数据库恢复脚本 (Linux/macOS)
# ==============================================
# 功能：从备份文件恢复数据库
# 用法：./restore-db.sh [备份文件名]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_DIR="${SCRIPT_DIR}/../data/postgres-backup"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}==============================================${NC}"
echo -e "${CYAN}  数据库恢复脚本${NC}"
echo -e "${CYAN}==============================================${NC}"
echo ""

# 查找最新的备份文件
if [ -z "$1" ]; then
    LATEST_BACKUP=$(ls -t "${BACKUP_DIR}"/*.dump 2>/dev/null | head -1)
    if [ -z "$LATEST_BACKUP" ]; then
        echo -e "${RED}[错误] 未找到备份文件${NC}"
        echo "请将备份文件放入: ${BACKUP_DIR}"
        exit 1
    fi
    echo -e "${YELLOW}使用最新备份文件:${NC}"
    echo "    ${LATEST_BACKUP}"
else
    LATEST_BACKUP="${BACKUP_DIR}/$1"
    if [ ! -f "$LATEST_BACKUP" ]; then
        echo -e "${RED}[错误] 备份文件不存在:${NC} $LATEST_BACKUP"
        exit 1
    fi
    echo -e "${YELLOW}使用指定备份文件:${NC}"
    echo "    ${LATEST_BACKUP}"
fi

echo ""

# 确认恢复
echo -e "${YELLOW}[警告] 此操作将覆盖现有数据库！${NC}"
echo -e "${YELLOW}数据库名称: assistant_db${NC}"
read -p "确认继续? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "已取消"
    exit 0
fi

echo ""

# 等待 PostgreSQL 就绪
echo -e "${YELLOW}[1] 等待 PostgreSQL 就绪...${NC}"
for i in {1..30}; do
    if docker exec assistant_db pg_isready -U postgres > /dev/null 2>&1; then
        echo -e "${GREEN}[OK] PostgreSQL 已就绪${NC}"
        break
    fi
    echo -n "."
    sleep 1
done
echo ""

# 执行恢复
echo -e "${YELLOW}[2] 恢复数据库...${NC}"
docker cp ${LATEST_BACKUP} assistant_db:/tmp/restore_backup.dump
docker exec -i assistant_db pg_restore -U postgres -d assistant_db -c --if-exists /tmp/restore_backup.dump || {
    echo -e "${YELLOW}[提示] 如果表已存在，忽略错误${NC}"
}
docker exec assistant_db rm -f /tmp/restore_backup.dump

echo ""
echo -e "${GREEN}==============================================${NC}"
echo -e "${GREEN}  [成功] 数据库恢复完成！${NC}"
echo -e "${GREEN}==============================================${NC}"
