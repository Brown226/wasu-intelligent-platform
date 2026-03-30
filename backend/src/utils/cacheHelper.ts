import { cacheGet, cacheSet, cacheDel, cacheDelPattern } from './cache.js'

export interface CacheOptions {
  ttl?: number
  keyPrefix?: string
}

export const withCache = async <T>(
  key: string,
  fetchFn: () => Promise<T>,
  options: CacheOptions = {}
): Promise<T> => {
  const { ttl = 3600, keyPrefix = 'cache' } = options
  const cacheKey = `${keyPrefix}:${key}`

  const cached = await cacheGet(cacheKey)
  if (cached !== null) {
    return cached
  }

  const data = await fetchFn()
  await cacheSet(cacheKey, data, ttl)

  return data
}

export const invalidateCache = async (pattern: string): Promise<void> => {
  await cacheDelPattern(pattern)
}

export const invalidateSingleCache = async (key: string): Promise<void> => {
  await cacheDel(key)
}
