#!/bin/bash
# ==============================================
# 生产环境部署脚本（保留原有数据）
# ==============================================
# 场景：已有生产数据，使用新镜像部署
# 流程：备份当前数据 → 部署新镜像 → 恢复原有数据
# 用法：./deploy-with-data.sh [新镜像包路径]

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="${SCRIPT_DIR}/data/postgres-backup"
IMAGES_DIR="${PROJECT_DIR}"

echo -e "${CYAN}==============================================${NC}"
echo -e "${CYAN}  生产环境部署脚本（保留原有数据）${NC}"
echo -e "${CYAN}==============================================${NC}"
echo ""

# 检查是否为直接更新（不使用新镜像包）
USE_NEW_IMAGES=false
if [ -n "$1" ] && [ -d "$1" ]; then
    USE_NEW_IMAGES=true
    IMAGES_DIR="$1"
    echo -e "${YELLOW}使用指定的镜像包目录: ${IMAGES_DIR}${NC}"
else
    echo -e "${YELLOW}将使用当前已构建的本地镜像${NC}"
fi
echo ""

# 1. 检查服务状态
echo -e "${YELLOW}[1] 检查当前服务状态...${NC}"
if docker ps | grep -q assistant_db; then
    echo -e "${GREEN}检测到正在运行的服务${NC}"
    RUNNING_SERVICES=true
else
    echo -e "${YELLOW}未检测到运行中的服务${NC}"
    RUNNING_SERVICES=false
fi

# 检查是否有本地备份文件
LOCAL_BACKUP="${BACKUP_DIR}/assistant_db_backup_latest.dump"
if [ -f "$LOCAL_BACKUP" ]; then
    echo -e "${GREEN}发现本地备份文件: ${LOCAL_BACKUP}${NC}"
    USE_LOCAL_BACKUP=true
else
    echo -e "${YELLOW}未发现本地备份文件: ${LOCAL_BACKUP}${NC}"
    USE_LOCAL_BACKUP=false
fi
echo ""

# 2. 备份生产数据
echo -e "${YELLOW}[2] 备份生产数据...${NC}"
if [ "$RUNNING_SERVICES" = true ]; then
    TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    BACKUP_FILE="production_backup_${TIMESTAMP}.dump"

    echo "正在备份数据库..."
    docker exec assistant_db pg_dump -U postgres -d assistant_db -Fc -b -v -f /tmp/${BACKUP_FILE}
    docker cp assistant_db:/tmp/${BACKUP_FILE} ${BACKUP_DIR}/${BACKUP_FILE}

    echo -e "${GREEN}[完成] 生产数据已备份: ${BACKUP_DIR}/${BACKUP_FILE}${NC}"
else
    echo -e "${YELLOW}[跳过] 无运行中的服务${NC}"
fi
echo ""

# 3. 导入新镜像
echo -e "${YELLOW}[3] 导入新镜像...${NC}"
if [ "$USE_NEW_IMAGES" = true ]; then
    echo "导入后端镜像..."
    docker load -i ${IMAGES_DIR}/assistant-backend.tar

    echo "导入前端镜像..."
    docker load -i ${IMAGES_DIR}/assistant-frontend.tar
else
    echo -e "${YELLOW}[跳过] 使用现有镜像${NC}"
fi

# 验证镜像
echo "验证镜像..."
docker images | grep -E "assistant-backend|assistant-frontend" || {
    echo -e "${RED}[错误] 镜像导入失败${NC}"
    exit 1
}
echo -e "${GREEN}[完成] 镜像导入完成${NC}"
echo ""

# 4. 停止并重建服务
echo -e "${YELLOW}[4] 重建服务...${NC}"
cd ${SCRIPT_DIR}

# 停止服务（保留数据卷）
echo "停止服务..."
docker compose down

# 重建并启动（保留 postgres_data 卷）
echo "启动服务..."
docker compose up -d

# 等待数据库就绪
echo "等待数据库就绪..."
for i in {1..30}; do
    if docker exec assistant_db pg_isready -U postgres > /dev/null 2>&1; then
        echo -e "${GREEN}数据库已就绪${NC}"
        break
    fi
    echo -n "."
    sleep 1
done
echo ""

# 5. 恢复生产数据
echo -e "${YELLOW}[5] 恢复生产数据...${NC}"

# 优先使用本地备份，其次使用最新的 production_backup
if [ "$USE_LOCAL_BACKUP" = true ]; then
    RESTORE_SOURCE="$LOCAL_BACKUP"
elif [ -n "$(ls -t ${BACKUP_DIR}/production_backup_*.dump 2>/dev/null | head -1)" ]; then
    RESTORE_SOURCE=$(ls -t ${BACKUP_DIR}/production_backup_*.dump 2>/dev/null | head -1)
fi

if [ -n "$RESTORE_SOURCE" ]; then
    echo "使用备份文件: ${RESTORE_SOURCE}"
    docker cp ${RESTORE_SOURCE} assistant_db:/tmp/restore_backup.dump
    docker exec -i assistant_db pg_restore -U postgres -d assistant_db -c --if-exists /tmp/restore_backup.dump
    docker exec assistant_db rm -f /tmp/restore_backup.dump
    echo -e "${GREEN}[完成] 生产数据已恢复${NC}"
else
    echo -e "${YELLOW}[跳过] 未找到备份文件${NC}"
fi
echo ""

# 6. 验证
echo -e "${YELLOW}[6] 验证部署...${NC}"
sleep 5

echo "检查容器状态:"
docker compose ps

echo ""
echo "检查后端健康:"
curl -s http://localhost:3005/api/health && echo "" || echo -e "${RED}后端健康检查失败${NC}"

echo ""
echo "检查数据库数据:"
TABLE_COUNT=$(docker exec assistant_db psql -U postgres -d assistant_db -t -c "SELECT COUNT(*) FROM users;" 2>/dev/null | tr -d ' ')
echo "用户表记录数: ${TABLE_COUNT}"
echo ""

# 7. 完成
echo -e "${GREEN}==============================================${NC}"
echo -e "${GREEN}  部署完成！${NC}"
echo -e "${GREEN}==============================================${NC}"
echo ""
echo -e "${YELLOW}访问地址:${NC}"
echo "  前端: http://localhost:8081"
echo "  后端: http://localhost:3005"
echo ""
echo -e "${YELLOW}数据备份位置:${NC}"
echo "  ${BACKUP_DIR}/"
echo ""
