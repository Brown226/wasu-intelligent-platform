import rateLimit from 'express-rate-limit'
import { Request, Response } from 'express'

// 从环境变量读取限流配置，如果设置为 'false' 则禁用限流
const isRateLimitEnabled = process.env.RATE_LIMIT_ENABLED !== 'false'

// 开发环境默认禁用限流
const isDev = process.env.NODE_ENV === 'development'

export const createRateLimiter = (windowMs: number, max: number, message?: string) => {
  return rateLimit({
    windowMs,
    max: isDev || !isRateLimitEnabled ? 999999 : max, // 开发环境或禁用时设置极大的限流值
    message: message || 'Too many requests from this IP, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req: Request) => {
      return req.path === '/api/health'
    }
  })
}

export const generalLimiter = createRateLimiter(
  15 * 60 * 1000,
  200,
  '每15分钟最多200次请求'
)

export const authLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  '每15分钟最多10次登录尝试'
)

export const chatLimiter = createRateLimiter(
  1 * 60 * 1000,
  30,
  '每分钟最多30次消息请求'
)

export const apiLimiter = createRateLimiter(
  1 * 60 * 1000,
  100,
  '每分钟最多100次API请求'
)
