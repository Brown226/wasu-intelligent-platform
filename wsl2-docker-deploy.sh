#!/bin/bash

# 华数智能平台 - WSL2 Docker 打包部署脚本
# 使用方法：
# 1. 打开 WSL2 终端
# 2. 运行：bash wsl2-docker-deploy.sh

set -e  # 遇到错误立即退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  华数智能平台 - WSL2 Docker 打包部署${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""

# 项目路径
PROJECT_ROOT="/mnt/e/智能化平台项目/智能化平台最终版"
WSL_PROJECT_NAME="intelligent-platform"
DEPLOY_PACKAGE_DIR="deployment-package"
DOCKER_IMAGES_DIR="docker-images"

echo -e "${YELLOW}[1/8] 检查环境...${NC}"

# 检查 Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}  ✗ Docker 未安装${NC}"
    exit 1
fi
echo -e "${GREEN}  ✓ Docker 已安装${NC}"

# 检查 Docker 是否运行
if ! docker info &> /dev/null; then
    echo -e "${RED}  ✗ Docker 未运行${NC}"
    exit 1
fi
echo -e "${GREEN}  ✓ Docker 正在运行${NC}"

echo ""
echo -e "${YELLOW}[2/8] 准备 WSL2 工作目录...${NC}"

# 创建软链接（如果不存在）
cd ~
if [ ! -d "$WSL_PROJECT_NAME" ]; then
    ln -s "$PROJECT_ROOT" "$WSL_PROJECT_NAME"
fi
echo -e "${GREEN}  ✓ WSL2 项目目录已准备${NC}"

echo ""
echo -e "${YELLOW}[3/8] 构建前端 Docker 镜像...${NC}"

cd "$WSL_PROJECT_NAME/frontend"
docker build -t assistant-frontend:latest .

if [ $? -ne 0 ]; then
    echo -e "${RED}  ✗ 前端镜像构建失败${NC}"
    exit 1
fi
echo -e "${GREEN}  ✓ 前端镜像构建完成${NC}"

echo ""
echo -e "${YELLOW}[4/8] 构建后端 Docker 镜像...${NC}"

cd "$WSL_PROJECT_NAME/backend"
docker build -t assistant-backend:latest .

if [ $? -ne 0 ]; then
    echo -e "${RED}  ✗ 后端镜像构建失败${NC}"
    exit 1
fi
echo -e "${GREEN}  ✓ 后端镜像构建完成${NC}"

echo ""
echo -e "${YELLOW}[5/8] 保存 Docker 镜像...${NC}"

# 创建镜像保存目录
mkdir -p ~/docker-images
mkdir -p "$WSL_PROJECT_NAME/$DOCKER_IMAGES_DIR"

# 保存镜像
echo -e "${CYAN}  保存前端镜像...${NC}"
docker save -o ~/docker-images/assistant-frontend.tar assistant-frontend:latest
cp ~/docker-images/assistant-frontend.tar "$WSL_PROJECT_NAME/$DOCKER_IMAGES_DIR/"

echo -e "${CYAN}  保存后端镜像...${NC}"
docker save -o ~/docker-images/assistant-backend.tar assistant-backend:latest
cp ~/docker-images/assistant-backend.tar "$WSL_PROJECT_NAME/$DOCKER_IMAGES_DIR/"

echo -e "${CYAN}  保存 PostgreSQL 镜像...${NC}"
docker save -o ~/docker-images/postgres_with_data.tar postgres_with_data:latest 2>/dev/null || true
if [ -f ~/docker-images/postgres_with_data.tar ]; then
    cp ~/docker-images/postgres_with_data.tar "$WSL_PROJECT_NAME/$DOCKER_IMAGES_DIR/"
fi

echo -e "${CYAN}  保存 Redis 镜像...${NC}"
docker save -o ~/docker-images/redis.tar redis:7-alpine 2>/dev/null || true
if [ -f ~/docker-images/redis.tar ]; then
    cp ~/docker-images/redis.tar "$WSL_PROJECT_NAME/$DOCKER_IMAGES_DIR/"
fi

echo -e "${GREEN}  ✓ Docker 镜像已保存${NC}"

echo ""
echo -e "${YELLOW}[6/8] 创建部署包...${NC}"

# 创建部署包目录
cd "$WSL_PROJECT_NAME"
if [ -d "$DEPLOY_PACKAGE_DIR" ]; then
    rm -rf "$DEPLOY_PACKAGE_DIR"
fi
mkdir -p "$DEPLOY_PACKAGE_DIR"

# 复制文件
echo -e "${CYAN}  复制配置文件...${NC}"
cp docker-compose.yml "$DEPLOY_PACKAGE_DIR/"
cp .env.example "$DEPLOY_PACKAGE_DIR/"

echo -e "${CYAN}  复制数据库文件...${NC}"
cp -r database "$DEPLOY_PACKAGE_DIR/"

echo -e "${CYAN}  复制脚本文件...${NC}"
if [ -d scripts ]; then
    cp -r scripts "$DEPLOY_PACKAGE_DIR/"
fi

echo -e "${CYAN}  复制 Docker 镜像...${NC}"
cp "$DOCKER_IMAGES_DIR"/*.tar "$DEPLOY_PACKAGE_DIR/" 2>/dev/null || true

echo -e "${GREEN}  ✓ 部署包文件已复制${NC}"

echo ""
echo -e "${YELLOW}[7/8] 创建快速部署脚本...${NC}"

cat > "$DEPLOY_PACKAGE_DIR/quick-deploy.sh" << 'DEPLOY_SCRIPT'
#!/bin/bash

echo "========================================"
echo "  华数智能平台 - 快速部署脚本"
echo "========================================"

# 检查是否 root
if [ "$EUID" -ne 0 ]; then
    echo "请使用 sudo 运行此脚本"
    exit 1
fi

cd /opt/intelligent-platform

# 加载 Docker 镜像
echo "加载 Docker 镜像..."
docker load -i assistant-frontend.tar
docker load -i assistant-backend.tar
if [ -f postgres_with_data.tar ]; then
    docker load -i postgres_with_data.tar
fi
if [ -f redis.tar ]; then
    docker load -i redis.tar
fi

# 配置环境变量
if [ ! -f .env ]; then
    echo "配置环境变量..."
    cp .env.example .env
    
    # 生成随机密钥
    JWT_SECRET=$(openssl rand -hex 32)
    API_KEY_SECRET=$(openssl rand -hex 32)
    
    sed -i "s/JWT_SECRET=.*/JWT_SECRET=$JWT_SECRET/" .env
    sed -i "s/API_KEY_SECRET=.*/API_KEY_SECRET=$API_KEY_SECRET/" .env
fi

# 启动服务
echo "启动服务..."
docker-compose up -d

# 等待服务启动
echo "等待服务启动（约 30 秒）..."
sleep 30

echo ""
echo "========================================"
echo "  部署完成！"
echo "========================================"
echo ""
echo "访问地址：http://$(hostname -I | awk '{print $1}')/"
echo ""
echo "管理命令:"
echo "  docker-compose ps          # 查看状态"
echo "  docker-compose logs -f     # 查看日志"
echo "  docker-compose down        # 停止服务"
echo "  docker-compose restart     # 重启服务"
echo ""

# 显示服务状态
echo "当前服务状态:"
docker-compose ps
DEPLOY_SCRIPT

chmod +x "$DEPLOY_PACKAGE_DIR/quick-deploy.sh"
echo -e "${GREEN}  ✓ 快速部署脚本已创建${NC}"

echo ""
echo -e "${YELLOW}[8/8] 压缩部署包...${NC}"

cd "$WSL_PROJECT_NAME"

# 压缩
tar -czf "$DEPLOY_PACKAGE_DIR.tar.gz" "$DEPLOY_PACKAGE_DIR/"

# 复制到 Windows 目录
cp "$DEPLOY_PACKAGE_DIR.tar.gz" "/mnt/e/智能化平台项目/智能化平台最终版/"

# 显示文件大小
FILE_SIZE=$(du -h "$DEPLOY_PACKAGE_DIR.tar.gz" | cut -f1)
echo -e "${GREEN}  ✓ 部署包已压缩${NC}"
echo -e "${CYAN}  📦 部署包大小：${FILE_SIZE}${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  🎉 WSL2 Docker 打包完成！${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${CYAN}📦 部署包位置:${NC}"
echo -e "   /mnt/e/智能化平台项目/智能化平台最终版/$DEPLOY_PACKAGE_DIR.tar.gz"
echo ""
echo -e "${YELLOW}📋 下一步操作:${NC}"
echo -e "   ${CYAN}1.${NC} 将部署包上传到 Linux 服务器"
echo -e "      ${BLUE}scp $DEPLOY_PACKAGE_DIR.tar.gz user@服务器IP:/opt/${NC}"
echo ""
echo -e "   ${CYAN}2.${NC} SSH 登录到服务器"
echo -e "      ${BLUE}ssh user@服务器IP${NC}"
echo ""
echo -e "   ${CYAN}3.${NC} 解压并部署"
echo -e "      ${BLUE}cd /opt${NC}"
echo -e "      ${BLUE}tar -xzf $DEPLOY_PACKAGE_DIR.tar.gz${NC}"
echo -e "      ${BLUE}cd $DEPLOY_PACKAGE_DIR${NC}"
echo -e "      ${BLUE}chmod +x quick-deploy.sh${NC}"
echo -e "      ${BLUE}sudo ./quick-deploy.sh${NC}"
echo ""
echo -e "${GREEN}========================================${NC}"
echo ""
