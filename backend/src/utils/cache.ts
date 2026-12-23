import Redis from 'ioredis'
import dotenv from 'dotenv'

dotenv.config()

const redis = new Redis({
  host: process.env.REDIS_HOST || 'redis',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: 3,
  retryStrategy: (times) => Math.min(times * 50, 2000),
  lazyConnect: true
})

redis.on('connect', () => {
  console.log('Redis connected successfully')
})

redis.on('error', (err) => {
  console.error('Redis connection error:', err)
})

export const cacheGet = async (key: string): Promise<any | null> => {
  try {
    const data = await redis.get(key)
    return data ? JSON.parse(data) : null
  } catch (error) {
    console.error('Cache get error:', error)
    return null
  }
}

export const cacheSet = async (key: string, value: any, ttl: number = 3600): Promise<void> => {
  try {
    await redis.setex(key, ttl, JSON.stringify(value))
  } catch (error) {
    console.error('Cache set error:', error)
  }
}

export const cacheDel = async (key: string): Promise<void> => {
  try {
    await redis.del(key)
  } catch (error) {
    console.error('Cache delete error:', error)
  }
}

export const cacheDelPattern = async (pattern: string): Promise<void> => {
  try {
    const keys = await redis.keys(pattern)
    if (keys.length > 0) {
      await redis.del(...keys)
    }
  } catch (error) {
    console.error('Cache delete pattern error:', error)
  }
}

export const cacheExists = async (key: string): Promise<boolean> => {
  try {
    const result = await redis.exists(key)
    return result === 1
  } catch (error) {
    console.error('Cache exists error:', error)
    return false
  }
}

export const cacheIncr = async (key: string, ttl?: number): Promise<number> => {
  try {
    const result = await redis.incr(key)
    if (ttl && result === 1) {
      await redis.expire(key, ttl)
    }
    return result
  } catch (error) {
    console.error('Cache increment error:', error)
    return 0
  }
}

export const cacheExpire = async (key: string, ttl: number): Promise<void> => {
  try {
    await redis.expire(key, ttl)
  } catch (error) {
    console.error('Cache expire error:', error)
  }
}

export default redis
