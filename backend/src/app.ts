import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import assistantRoutes from './routes/assistantRoutes.js'
import permissionRoutes from './routes/permissionRoutes.js'
import logRoutes from './routes/logRoutes.js'
import departmentRoutes from './routes/departmentRoutes.js'
import { errorHandler } from './middleware/errorHandler.js'
import { config } from './config/config.js'
import { generalLimiter, authLimiter, chatLimiter } from './middleware/rateLimit.js'
import { healthCheck, metricsMiddleware } from './middleware/health.js'
import { initRedis } from './services/cacheService.js'
import { MarkItDownService } from './services/markitdownService.js'

dotenv.config()

const app = express()
const PORT = config.port
const isProduction = process.env.NODE_ENV === 'production'
const corsOrigins = config.cors.origin
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
const corsOriginConfig = corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins

// 中间件
app.use(cors({
  origin: corsOriginConfig,
  credentials: config.cors.credentials
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// 指标监控中间件
app.use(metricsMiddleware)

// 应用通用限流
app.use(generalLimiter)

// 路由
app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/assistants', assistantRoutes)
app.use('/api/permissions', permissionRoutes)
app.use('/api/logs', logRoutes)
app.use('/api/departments', departmentRoutes)
// 添加聊天路由
import chatRoutes from './routes/chatRoutes.js'
app.use('/api/chat', chatLimiter, chatRoutes)

// 健康检查
app.get('/api/health', healthCheck)

if (!isProduction) {
  app.post('/api/test', (req, res) => {
    console.log('收到测试请求:', req.body)
    res.json({ success: true, message: '测试请求成功', data: req.body })
  })

  app.use((req, res, next) => {
    console.log(`收到请求: ${req.method} ${req.originalUrl}`)
    console.log('请求参数:', req.query)
    console.log('请求体:', req.body)
    next()
  })
}

// 添加管理后台路由
import adminRoutes from './routes/adminRoutes.js'
app.use('/api/admin', adminRoutes)

// 添加工具管理路由
import toolRoutes from './routes/toolRoutes.js'
app.use('/api/tools', toolRoutes)

// 404 处理
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: '请求的资源不存在'
  })
})

// 错误处理
app.use(errorHandler)

// 初始化 Redis 并启动服务器
const startServer = async () => {
  // 初始化 Redis 缓存
  await initRedis()

  // 初始化 MarkItDown 服务（HTTP 模式，无需预初始化）
  try {
    MarkItDownService.getInstance()
    console.log('MarkItDown 服务初始化成功')
  } catch (error) {
    console.error('MarkItDown 服务初始化失败:', error)
    console.warn('文件转换功能可能不可用')
  }

  app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`)
  })
}

startServer().catch(console.error)
