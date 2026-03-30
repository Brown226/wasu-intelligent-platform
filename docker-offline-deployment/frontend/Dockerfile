# ==============================================
# 前端 Dockerfile - 离线部署版本
# 多阶段构建，优化镜像大小
# ==============================================

# ==================== 阶段 1: 构建阶段 ====================
FROM node:20-alpine AS builder

# 设置工作目录
WORKDIR /app

# 设置构建参数
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

# 复制 package.json 和 package-lock.json
COPY package*.json ./

# 安装依赖（使用 npm ci 确保可重复构建）
RUN npm ci --include=dev

# 复制源代码
COPY . .

# 构建生产版本
RUN npm run build

# ==================== 阶段 2: 生产运行阶段 ====================
FROM nginx:1.25-alpine AS production

# 安装必要的工具
RUN apk add --no-cache curl ca-certificates

# 复制自定义 Nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 从构建阶段复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

# 创建健康检查脚本
RUN echo '#!/bin/sh' > /healthcheck.sh && \
    echo 'curl -f http://localhost:80/ || exit 1' >> /healthcheck.sh && \
    chmod +x /healthcheck.sh

# 设置文件权限
RUN chown -R nginx:nginx /usr/share/nginx/html

# 暴露端口
EXPOSE 80

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD /healthcheck.sh

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
