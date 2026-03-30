const env = (import.meta as any)?.env ?? {}

// 使用相对路径，让请求通过Vite代理
export const API_BASE_URL = env.VITE_API_BASE_URL || '/api'
export const TOKEN_KEY = 'auth_token'
export const USER_KEY = 'auth_user'
export const CREDENTIALS_KEY = 'auth_credentials'
export const PERMISSION_CACHE_KEY = 'permission_cache'

// 二级助手缓存
export const ASSISTANT_CACHE_KEY = 'assistant_secondary_cache'
export const ASSISTANT_CACHE_TTL = 15 * 60 * 1000 // 15分钟
