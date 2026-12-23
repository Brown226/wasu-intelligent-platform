import { Request } from 'express'

export const getClientIP = (req: Request): string => {
  let ip = (
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    (req.headers['x-real-ip'] as string) ||
    req.socket.remoteAddress ||
    req.connection.remoteAddress ||
    'unknown'
  )

  // 处理 IPv6 映射的 IPv4 地址 (例如 ::ffff:127.0.0.1)
  if (ip.startsWith('::ffff:')) {
    ip = ip.substring(7)
  }
  
  // 简单的格式校验，如果看起来不像IP则保持原样（这里主要针对IPv4做清理）
  // 实际生产中可能需要更严格的校验库
  return ip
}


