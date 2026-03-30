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

# ==================== 阶段 2: Python 依赖下载阶段 ====================
FROM python:3.12-alpine AS python-builder

# 安装编译依赖
RUN apk add --no-cache \
    gcc \
    musl-dev \
    python3-dev \
    libffi-dev \
    openssl-dev \
    cargo \
    py3-pip

# 创建虚拟环境并安装 MarkItDown
RUN python3 -m venv /opt/venv && \
    /opt/venv/bin/pip install --no-cache-dir --upgrade pip && \
    /opt/venv/bin/pip install --no-cache-dir markitdown

# ==================== 阶段 3: 生产运行阶段 ====================
FROM node:20-alpine AS production

# 安装系统依赖
RUN apk add --no-cache \
    ca-certificates \
    wget \
    python3 \
    py3-pip \
    bash \
    postgresql-client \
    libffi \
    openssl

# 从 Python 构建阶段复制虚拟环境
COPY --from=python-builder /opt/venv /opt/venv

# 创建非 root 用户
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# 设置工作目录
WORKDIR /app

# 设置环境变量
ENV NODE_ENV=production \
    PORT=3005 \
    TZ=Asia/Shanghai \
    PYTHON_PATH=/opt/venv/bin/python3 \
    VENV_PATH=/opt/venv \
    MARKITDOWN_ENABLED=true \
    PATH="/opt/venv/bin:$PATH"

# 从 Node.js 构建阶段复制生产依赖
COPY --from=node-builder --chown=nodejs:nodejs /app/node_modules ./node_modules

# 从 Node.js 构建阶段复制编译后的代码
COPY --from=node-builder --chown=nodejs:nodejs /app/dist ./dist

# 从 Node.js 构建阶段复制 package.json
COPY --from=node-builder --chown=nodejs:nodejs /app/package.json ./package.json

# 从 Node.js 构建阶段复制 scripts 目录
COPY --from=node-builder --chown=nodejs:nodejs /app/scripts ./scripts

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

# 启动应用
CMD ["node", "dist/app.js"]
