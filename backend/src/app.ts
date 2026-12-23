import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/authRoutes'
import userRoutes from './routes/userRoutes'
import assistantRoutes from './routes/assistantRoutes'
import permissionRoutes from './routes/permissionRoutes'
import logRoutes from './routes/logRoutes'
import departmentRoutes from './routes/departmentRoutes'
import adminRoutes from './routes/adminRoutes'
import chatRoutes from './routes/chatRoutes'
import { errorHandler } from './middleware/errorHandler'
import { syncAllAssistants } from './services/secondarySyncService'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

// 中间件
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// 路由
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/assistants', assistantRoutes)
app.use('/api/permissions', permissionRoutes)
app.use('/api/logs', logRoutes)
app.use('/api/departments', departmentRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/chat', chatRoutes)

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 错误处理
app.use(errorHandler)

// 只在非测试环境下启动服务器
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`)
    setInterval(() => {
      syncAllAssistants().catch(() => {})
    }, 60 * 60 * 1000)
  })
}

export default app

