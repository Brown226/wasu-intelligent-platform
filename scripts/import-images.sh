#!/bin/bash
# ==============================================
# Docker镜像导入脚本 - 用于在离线环境中导入所有镜像
# 用途: 从tar文件导入Docker镜像到本地Docker环境
# 使用方法: 在离线环境中运行此脚本
# 前提条件: 将docker-images-offline目录复制到此脚本所在目录
# ==============================================

set -e

echo "========================================"
echo "Docker镜像导入工具"
echo "========================================"
echo ""

# 检查Docker是否运行
if ! docker version > /dev/null 2>&1; then
    echo "[错误] Docker未运行或未安装，请先启动Docker"
    exit 1
fi

# 设置镜像目录
IMAGE_DIR="docker-images-offline"
if [ ! -d "$IMAGE_DIR" ]; then
    echo "[错误] 找不到镜像目录: $IMAGE_DIR"
    echo "请先运行 ./export-images.sh 导出镜像"
    exit 1
fi

echo "[1/3] 导入基础Docker镜像..."
echo ""

# 遍历镜像目录中的所有tar文件
for TAR_FILE in "$IMAGE_DIR"/*.tar; do
    if [ -f "$TAR_FILE" ]; then
        echo "正在导入: $TAR_FILE"
        
        if docker load -i "$TAR_FILE"; then
            echo "[成功] 已导入: $TAR_FILE"
        else
            echo "[错误] 导入失败: $TAR_FILE"
        fi
        echo ""
    fi
done

echo "[2/3] 验证镜像..."
echo ""

# 验证关键镜像是否存在
REQUIRED_IMAGES=(
    "postgres:15-alpine"
    "node:20-alpine"
    "nginx:1.25-alpine"
    "redis:7-alpine"
    "assistant-backend:latest"
    "assistant-frontend:latest"
)

for IMAGE in "${REQUIRED_IMAGES[@]}"; do
    if docker images "$IMAGE" --format "{{.Repository}}:{{.Tag}}" | grep -q "$IMAGE"; then
        echo "[成功] 镜像已就绪: $IMAGE"
    else
        echo "[警告] 镜像不存在: $IMAGE"
    fi
done

echo ""
echo "[3/3] 显示已导入的镜像列表..."
echo ""
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}\t{{.CreatedAt}}"

echo "========================================"
echo "导入完成!"
echo "========================================"
echo ""
echo "下一步:"
echo "1. 根据需要修改 .env 文件配置"
echo "2. 运行 docker-compose up -d 启动服务"
echo ""