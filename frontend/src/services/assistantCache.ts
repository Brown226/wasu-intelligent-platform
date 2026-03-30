/**
 * 二级助手缓存模块
 *
 * 特性：
 * - 内存缓存 + localStorage 持久化
 * - TTL 过期机制（默认 15 分钟）
 * - 支持按 primary_id 分组存储
 * - 提供手动刷新和清除缓存功能
 */

import { SecondaryAssistant } from '../types'

const CACHE_KEY = 'assistant_secondary_cache'
const CACHE_TTL = 15 * 60 * 1000 // 15分钟

interface CacheEntry {
  timestamp: number
  data: SecondaryAssistant[]
}

interface CacheSchema {
  all: CacheEntry
  byPrimary: Record<string, CacheEntry>
}

/**
 * 从 localStorage 加载缓存
 */
const loadFromStorage = (): CacheSchema | null => {
  const raw = localStorage.getItem(CACHE_KEY)
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as CacheSchema
    // 检查是否过期
    if (Date.now() - parsed.all.timestamp > CACHE_TTL) {
      localStorage.removeItem(CACHE_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

// 内存缓存 - 初始化时从 localStorage 加载
let memoryCache: CacheSchema = (() => {
  const cached = loadFromStorage()
  return cached || {
    all: { timestamp: 0, data: [] },
    byPrimary: {}
  }
})()

/**
 * 保存缓存到 localStorage
 */
const saveToStorage = (cache: CacheSchema) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch (error) {
    console.warn('保存缓存到 localStorage 失败:', error)
  }
}

/**
 * 获取所有二级助手（带缓存）
 * @param fetcher - 数据获取函数
 * @param forceRefresh - 是否强制刷新
 */
export const getAllSecondaryAssistants = (
  fetcher: () => Promise<SecondaryAssistant[]>,
  forceRefresh = false
): Promise<SecondaryAssistant[]> => {
  // 强制刷新
  if (forceRefresh) {
    return fetcher().then(data => {
      memoryCache.all = { timestamp: Date.now(), data }
      saveToStorage(memoryCache)
      return data
    })
  }

  // 检查内存缓存
  if (memoryCache.all.data.length > 0 &&
      Date.now() - memoryCache.all.timestamp < CACHE_TTL) {
    return Promise.resolve(memoryCache.all.data)
  }

  // 检查 localStorage 缓存
  const storageCache = loadFromStorage()
  if (storageCache && storageCache.all.data.length > 0) {
    memoryCache = storageCache
    return Promise.resolve(memoryCache.all.data)
  }

  // 缓存未命中，发起请求
  return fetcher().then(data => {
    memoryCache.all = { timestamp: Date.now(), data }
    saveToStorage(memoryCache)
    return data
  })
}

/**
 * 获取指定一级助手的二级助手（带缓存）
 * @param primaryId - 一级助手 ID
 * @param fetcher - 数据获取函数
 * @param forceRefresh - 是否强制刷新
 */
export const getSecondaryAssistantsByPrimaryId = (
  primaryId: string,
  fetcher: (id: string) => Promise<SecondaryAssistant[]>,
  forceRefresh = false
): Promise<SecondaryAssistant[]> => {
  // 强制刷新
  if (forceRefresh) {
    return fetcher(primaryId).then(data => {
      memoryCache.byPrimary[primaryId] = { timestamp: Date.now(), data }
      saveToStorage(memoryCache)
      return data
    })
  }

  // 检查内存缓存
  const cached = memoryCache.byPrimary[primaryId]
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return Promise.resolve(cached.data)
  }

  // 从总缓存中过滤
  if (memoryCache.all.data.length > 0 &&
      Date.now() - memoryCache.all.timestamp < CACHE_TTL) {
    const filtered = memoryCache.all.data.filter(
      sec => sec.primary_assistant_id === primaryId
    )
    if (filtered.length > 0) {
      memoryCache.byPrimary[primaryId] = { timestamp: Date.now(), data: filtered }
      return Promise.resolve(filtered)
    }
  }

  // 缓存未命中，发起请求
  return fetcher(primaryId).then(data => {
    memoryCache.byPrimary[primaryId] = { timestamp: Date.now(), data }
    saveToStorage(memoryCache)
    return data
  })
}

/**
 * 清除缓存
 * @param primaryId - 指定清除某个一级助手的缓存，不传则清除所有
 */
export const clearCache = (primaryId?: string) => {
  if (primaryId) {
    delete memoryCache.byPrimary[primaryId]
  } else {
    memoryCache = { all: { timestamp: 0, data: [] }, byPrimary: {} }
    localStorage.removeItem(CACHE_KEY)
  }
  saveToStorage(memoryCache)
}

export const clearAssistantCache = clearCache

/**
 * 检查缓存是否有效
 * @param primaryId - 检查某个一级助手的缓存，不传则检查总缓存
 */
export const isCacheValid = (primaryId?: string): boolean => {
  if (primaryId) {
    const cached = memoryCache.byPrimary[primaryId]
    return cached ? Date.now() - cached.timestamp < CACHE_TTL : false
  }
  return memoryCache.all.data.length > 0 &&
         Date.now() - memoryCache.all.timestamp < CACHE_TTL
}
