import { Request, Response } from 'express'

export const createRateLimiter = (windowMs: number, max: number, message?: string) => {
  return (req: Request, res: Response, next: Function) => {
    next()
  }
}

export const generalLimiter = createRateLimiter(15 * 60 * 1000, 200)
export const authLimiter = createRateLimiter(15 * 60 * 1000, 10)
export const chatLimiter = createRateLimiter(1 * 60 * 1000, 30)
export const apiLimiter = createRateLimiter(1 * 60 * 1000, 100)
