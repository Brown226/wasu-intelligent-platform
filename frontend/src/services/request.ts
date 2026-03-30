import axios, { AxiosRequestConfig, AxiosResponse } from 'axios'

export interface RequestOptions {
  retry?: {
    maxRetries?: number
    delayMs?: number
  }
}

export const normalizeError = (error: any) => {
  if (axios.isAxiosError(error)) {
    let message = 
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      '请求失败'
    
    // 过滤Go内存地址格式的错误信息，例如 [0xc00c7e6190 0xc00c7e6260]
    if (typeof message === 'string') {
      const goMemoryAddressRegex = /\[0x[0-9a-fA-F]+( 0x[0-9a-fA-F]+)*\]/g
      message = message.replace(goMemoryAddressRegex, '')
      message = message.trim() || '请求失败'
    }
    
    return new Error(message)
  }
  if (error instanceof Error) {
    // 同样过滤Error对象的message中的Go内存地址
    if (typeof error.message === 'string') {
      const goMemoryAddressRegex = /\[0x[0-9a-fA-F]+( 0x[0-9a-fA-F]+)*\]/g
      const filteredMessage = error.message.replace(goMemoryAddressRegex, '').trim()
      if (filteredMessage !== error.message) {
        return new Error(filteredMessage || '请求失败')
      }
    }
    return error
  }
  return new Error(String(error ?? '请求失败'))
}

// 过滤对象中的Go内存地址
export const filterGoMemoryAddresses = (obj: any): any => {
  if (typeof obj === 'string') {
    const goMemoryAddressRegex = /\[0x[0-9a-fA-F]+( 0x[0-9a-fA-F]+)*\]/g
    return obj.replace(goMemoryAddressRegex, '')
  } else if (Array.isArray(obj)) {
    return obj.map(item => filterGoMemoryAddresses(item))
  } else if (obj !== null && typeof obj === 'object') {
    const filteredObj: any = {}
    for (const [key, value] of Object.entries(obj)) {
      filteredObj[key] = filterGoMemoryAddresses(value)
    }
    return filteredObj
  }
  return obj
}

export async function request<T = any>(
  config: AxiosRequestConfig,
  options?: RequestOptions
): Promise<AxiosResponse<T>> {
  const maxRetries = options?.retry?.maxRetries ?? 0
  const delayMs = options?.retry?.delayMs ?? 500

  let attempt = 0
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      return await axios.request<T>(config)
    } catch (err) {
      const normalized = normalizeError(err)
      if (attempt >= maxRetries) {
        throw normalized
      }
      attempt += 1
      await new Promise(resolve => setTimeout(resolve, delayMs))
    }
  }
}
