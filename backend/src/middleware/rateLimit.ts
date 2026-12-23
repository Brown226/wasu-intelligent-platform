import rateLimit from 'express-rate-limit'
import { Request, Response } from 'express'

export const createRateLimiter = (windowMs: number, max: number, message?: string) => {
  return rateLimit({
    windowMs,
    max,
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
  2000,
  '每15分钟最多2000次请求'
)

export const authLimiter = createRateLimiter(
  15 * 60 * 1000,
  1000,
  '每15分钟最多1000次登录尝试'
)

export const chatLimiter = createRateLimiter(
  1 * 60 * 1000,
  1200,
  '每分钟最多1200次消息请求'
)

export const apiLimiter = createRateLimiter(
  1 * 60 * 1000,
  5000,
  '每分钟最多5000次API请求'
)
