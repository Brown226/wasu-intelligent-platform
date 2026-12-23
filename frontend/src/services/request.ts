import axios, { AxiosRequestConfig, AxiosResponse } from 'axios'

export interface RequestOptions {
  retry?: {
    maxRetries?: number
    delayMs?: number
  }
}

export const normalizeError = (error: any) => {
  if (axios.isAxiosError(error)) {
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      '请求失败'
    return new Error(message)
  }
  if (error instanceof Error) return error
  return new Error(String(error ?? '请求失败'))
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
