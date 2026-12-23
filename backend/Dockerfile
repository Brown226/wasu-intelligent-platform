# ==============================================
# 后端 Dockerfile
# ==============================================
# 多阶段构建，优化镜像大小

# ==================== 阶段1: 构建阶段 ====================
FROM node:20-alpine AS builder

# 设置工作目录
WORKDIR /app

# 设置构建参数
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

# 安装构建依赖 (用于编译TypeScript)
COPY package*.json ./
RUN npm ci --include=dev

# 复制源代码
COPY . .

# 编译TypeScript
RUN npm run build

# 清理开发依赖，只保留生产依赖
RUN npm prune --production

# ==================== 阶段2: 生产运行阶段 ====================
FROM node:20-alpine AS production

# 安装系统依赖 (用于node-gyp编译的模块)
RUN apk add --no-cache \
    ca-certificates \
    wget

# 创建非root用户
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# 设置工作目录
WORKDIR /app

# 设置环境变量
ENV NODE_ENV=production \
    PORT=3005 \
    TZ=Asia/Shanghai

# 从构建阶段复制生产依赖
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules

# 从构建阶段复制编译后的代码
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist

# 复制package.json (用于某些工具读取版本信息)
COPY --from=builder --chown=nodejs:nodejs /app/package.json ./package.json

# 创建日志目录
RUN mkdir -p /app/logs && chown -R nodejs:nodejs /app/logs

# 创建上传文件临时目录
RUN mkdir -p /tmp/chat-uploads && chown -R nodejs:nodejs /tmp/chat-uploads

# 切换到非root用户
USER nodejs

# 暴露端口
EXPOSE 3005

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost:3005/api/health || exit 1

# 启动应用
CMD ["node", "dist/app.js"]
