import { Request, Response, NextFunction } from 'express'

interface HealthCheck {
  status: 'healthy' | 'degraded' | 'unhealthy'
  timestamp: string
  uptime: number
  services: {
    database: boolean
    redis: boolean
  }
  metrics: {
    memory: NodeJS.MemoryUsage
    cpu: NodeJS.CpuUsage
  }
}

let dbHealthy = true
let redisHealthy = true

export const setDatabaseHealth = (healthy: boolean) => {
  dbHealthy = healthy
}

export const setRedisHealth = (healthy: boolean) => {
  redisHealthy = healthy
}

export const healthCheck = async (req: Request, res: Response) => {
  const uptime = process.uptime()
  const memory = process.memoryUsage()
  const cpu = process.cpuUsage()

  const services = {
    database: dbHealthy,
    redis: redisHealthy
  }

  const allHealthy = Object.values(services).every(v => v)

  const health: HealthCheck = {
    status: allHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime,
    services,
    metrics: {
      memory,
      cpu
    }
  }

  const statusCode = allHealthy ? 200 : 503
  res.status(statusCode).json(health)
}

export const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now()

  res.on('finish', () => {
    const duration = Date.now() - start
    const memoryUsage = process.memoryUsage()

    console.log({
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      memory: {
        used: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
        total: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`
      }
    })
  })

  next()
}
