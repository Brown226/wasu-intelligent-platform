# ==============================================
# 后端 Dockerfile - 离线部署版本
# 多阶段构建，支持 MarkItDown 文件转换服务
# ==============================================

# ==================== 阶段 1: Node.js 构建阶段 ====================
FROM node:20-alpine AS node-builder

# 设置工作目录
WORKDIR /app

# 设置构建参数
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

# 安装构建依赖 (用于编译 TypeScript)
COPY package*.json ./
RUN npm ci --include=dev

# 复制源代码
COPY . .

# 编译 TypeScript
RUN npm run build

# 清理开发依赖，只保留生产依赖
RUN npm prune --production

# ==================== 阶段 2: Python 环境构建阶段 ====================
FROM python:3.10-slim AS python-builder

# 设置工作目录
WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    python3-dev \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# 创建 Python 虚拟环境
RUN python3 -m venv /opt/venv
ENV VENV_PATH=/opt/venv
ENV PATH="$VENV_PATH/bin:$PATH"

# 升级 pip
RUN pip install --no-cache-dir --upgrade pip

# 安装 MarkItDown 及其依赖
# 首先尝试从 PyPI 安装，如果失败则尝试本地包
RUN pip install --no-cache-dir markitdown || \
    (echo "尝试从本地安装 MarkItDown..." && \
     if [ -d "markitdown" ] && [ -f "markitdown/setup.py" ]; then \
         pip install --no-cache-dir ./markitdown; \
     fi)

# 安装其他 Python 依赖（如果有 requirements.txt）
RUN if [ -f "requirements.txt" ]; then \
        pip install --no-cache-dir -r requirements.txt; \
    fi

# ==================== 阶段 3: 生产运行阶段 ====================
FROM node:20-alpine AS production

# 安装系统依赖 (用于 node-gyp 编译的模块和 Python 运行时)
RUN apk add --no-cache \
    ca-certificates \
    wget \
    python3 \
    py3-pip \
    py3-virtualenv \
    bash \
    postgresql-client

# 创建非 root 用户
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# 设置工作目录
WORKDIR /app

# 设置环境变量
ENV NODE_ENV=production \
    PORT=3005 \
    TZ=Asia/Shanghai \
    PYTHON_PATH=/usr/bin/python3 \
    VENV_PATH=/opt/venv \
    MARKITDOWN_ENABLED=true \
    PATH="/opt/venv/bin:$PATH"

# 从 Node.js 构建阶段复制生产依赖
COPY --from=node-builder --chown=nodejs:nodejs /app/node_modules ./node_modules

# 从 Node.js 构建阶段复制编译后的代码
COPY --from=node-builder --chown=nodejs:nodejs /app/dist ./dist

# 从 Node.js 构建阶段复制 package.json (用于某些工具读取版本信息)
COPY --from=node-builder --chown=nodejs:nodejs /app/package.json ./package.json

# 从 Python 构建阶段复制虚拟环境
COPY --from=python-builder --chown=nodejs:nodejs /opt/venv /opt/venv

# 复制 MarkItDown Python 包到容器（用于运行时访问，如果存在）
RUN if [ -d "/app/markitdown" ]; then \
        cp -r /app/markitdown ./markitdown; \
        chown -R nodejs:nodejs ./markitdown; \
    else \
        echo "MarkItDown 本地包不存在，使用 PyPI 版本"; \
    fi

# 创建日志目录
RUN mkdir -p /app/logs && chown -R nodejs:nodejs /app/logs

# 创建上传文件临时目录
RUN mkdir -p /tmp/chat-uploads && chown -R nodejs:nodejs /tmp/chat-uploads

# 创建 MarkItDown 临时文件目录
RUN mkdir -p /tmp/markitdown && chown -R nodejs:nodejs /tmp/markitdown

# 创建数据目录
RUN mkdir -p /app/data && chown -R nodejs:nodejs /app/data

# 切换到非 root 用户
USER nodejs

# 暴露端口
EXPOSE 3005

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost:3005/api/health || exit 1

# 启动应用（使用实验性标志支持无扩展名的 ESM 导入）
CMD ["node", "--experimental-specifier-resolution=node", "dist/app.js"]
