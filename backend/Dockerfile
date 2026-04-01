# ==============================================
# 后端 Dockerfile - 离线部署版本
# ==============================================

# ==================== 阶段 1: Node.js 构建阶段 ====================
FROM node:20-alpine AS node-builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN npm run build

# ==================== 阶段 2: 生产运行阶段 ====================
FROM node:20-alpine AS production

RUN apk add --no-cache \
    ca-certificates \
    wget \
    bash \
    postgresql-client

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3005 \
    TZ=Asia/Shanghai

COPY --from=node-builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=node-builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=node-builder --chown=nodejs:nodejs /app/package.json ./package.json
COPY --from=node-builder --chown=nodejs:nodejs /app/scripts ./scripts

RUN mkdir -p /app/logs && chown -R nodejs:nodejs /app/logs
RUN mkdir -p /tmp/chat-uploads && chown -R nodejs:nodejs /tmp/chat-uploads

USER nodejs

EXPOSE 3005

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost:3005/api/health || exit 1

CMD ["node", "dist/app.js"]
