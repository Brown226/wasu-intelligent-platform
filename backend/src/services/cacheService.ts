import type { QueryResult } from 'pg'

let redisModule: any = null
let redisModuleLoaded = false

const loadRedisModule = async () => {
  if (redisModuleLoaded) return
  try {
    redisModule = await import('redis')
    redisModuleLoaded = true
  } catch {
    console.log('Redis 模块未安装，使用内存缓存模式')
  }
}

let redisClient: any = null
const CACHE_TTL = 300

export const initRedis = async (): Promise<any | null> => {
  await loadRedisModule()

  if (!redisModule) {
    console.log('Redis 模块不可用，使用内存缓存')
    return null
  }

  if (redisClient) {
    return redisClient
  }

  try {
    const redisPassword = process.env.REDIS_PASSWORD || ''
    const redisHost = process.env.REDIS_HOST || 'localhost'
    const redisPort = process.env.REDIS_PORT || '6380'
    const redisUrl = redisPassword
      ? `redis://:${redisPassword}@${redisHost}:${redisPort}`
      : `redis://${redisHost}:${redisPort}`

    redisClient = redisModule.createClient({
      url: redisUrl,
      socket: {
        reconnectStrategy: (retries: number) => {
          if (retries > 10) {
            console.error('Redis 重连失败，放弃连接')
            return new Error('Redis connection lost')
          }
          return Math.min(retries * 100, 3000)
        }
      }
    })

    redisClient.on('error', (err: Error) => {
      console.error('Redis 错误:', err)
    })

    redisClient.on('connect', () => {
      console.log('Redis 连接成功')
    })

    await redisClient.connect()
    console.log('Redis 初始化成功')
    return redisClient
  } catch (error) {
    console.error('Redis 连接失败，继续使用无缓存模式:', error)
    redisClient = null
    return null
  }
}

export const getCache = async <T>(key: string): Promise<T | null> => {
  if (!redisClient) {
    return null
  }

  try {
    const cached = await redisClient.get(key)
    if (cached) {
      return JSON.parse(cached) as T
    }
    return null
  } catch (error) {
    console.error(`获取缓存失败 [${key}]:`, error)
    return null
  }
}

export const setCache = async <T>(key: string, value: T, ttl: number = CACHE_TTL): Promise<void> => {
  if (!redisClient) {
    return
  }

  try {
    await redisClient.set(key, JSON.stringify(value), {
      EX: ttl
    })
  } catch (error) {
    console.error(`设置缓存失败 [${key}]:`, error)
  }
}

export const deleteCache = async (key: string): Promise<void> => {
  if (!redisClient) {
    return
  }

  try {
    await redisClient.del(key)
  } catch (error) {
    console.error(`删除缓存失败 [${key}]:`, error)
  }
}

export const cacheAssistantData = {
  getAccessible: async (departmentId: number) => {
    const key = `assistants:accessible:${departmentId}`
    return getCache<QueryResult>(key)
  },
  setAccessible: async (departmentId: number, data: any) => {
    const key = `assistants:accessible:${departmentId}`
    await setCache(key, data, CACHE_TTL)
  },

  getAllPrimary: async () => {
    const key = 'assistants:primary:all'
    return getCache<QueryResult>(key)
  },
  setAllPrimary: async (data: any) => {
    const key = 'assistants:primary:all'
    await setCache(key, data, CACHE_TTL)
  },

  getPrimaryById: async (id: string) => {
    const key = `assistants:primary:${id}`
    return getCache<QueryResult>(key)
  },
  setPrimaryById: async (id: string, data: any) => {
    const key = `assistants:primary:${id}`
    await setCache(key, data, CACHE_TTL)
  },

  getSecondary: async (primaryId?: string) => {
    const key = `assistants:secondary:${primaryId || 'all'}`
    return getCache<QueryResult>(key)
  },
  setSecondary: async (primaryId: string | undefined, data: any) => {
    const key = `assistants:secondary:${primaryId || 'all'}`
    await setCache(key, data, CACHE_TTL)
  }
}

export const getOrSetCache = async <T>(
  key: string,
  fetchFn: () => Promise<T>,
  ttl: number = CACHE_TTL
): Promise<T> => {
  const cached = await getCache<T>(key)
  if (cached !== null) {
    return cached
  }

  const data = await fetchFn()
  await setCache(key, data, ttl)

  return data
}
