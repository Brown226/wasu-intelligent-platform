import axios, { AxiosRequestConfig, AxiosResponse } from 'axios'
import { withRetry, CircuitBreaker, RetryOptions } from './api/retry'

export interface RequestOptions {
  retry?: RetryOptions;
}

export const normalizeError = (error: any) => {
  if (axios.isAxiosError(error)) {
    let message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      '请求失败'

    if (typeof message === 'string') {
      const goMemoryAddressRegex = /\[0x[0-9a-fA-F]+( 0x[0-9a-fA-F]+)*\]/g
      message = message.replace(goMemoryAddressRegex, '')
      message = message.trim() || '请求失败'
    }

    return new Error(message)
  }
  if (error instanceof Error) {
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

const globalCircuitBreaker = new CircuitBreaker(5, 60000)

export async function request<T = any>(
  config: AxiosRequestConfig,
  options?: RequestOptions
): Promise<AxiosResponse<T>> {
  if (!options?.retry?.maxRetries || options.retry.maxRetries <= 0) {
    return axios.request<T>(config)
  }

  const retryOptions: RetryOptions = {
    maxRetries: options.retry.maxRetries,
    baseDelay: options.retry.baseDelay ?? 1000,
    maxDelay: options.retry.maxDelay ?? 30000,
    ...options.retry,
  }

  return withRetry(async () => {
    return globalCircuitBreaker.execute(async () => {
      const response = await axios.request<T>(config)
      return response
    })
  }, retryOptions)
}

export { CircuitBreaker }
