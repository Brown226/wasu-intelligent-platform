const isProduction = process.env.NODE_ENV === 'production'

const getRequiredEnv = (name: string): string => {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`缺少必要环境变量: ${name}`)
  }
  return value
}

const getEnv = (name: string, fallback: string): string => {
  const value = process.env[name]?.trim()
  return value || fallback
}

const corsOrigin = getEnv('CORS_ORIGIN', 'http://localhost:5175')
if (isProduction && corsOrigin === '*') {
  throw new Error('生产环境禁止使用通配符 CORS_ORIGIN')
}

export const config = {
  port: parseInt(getEnv('PORT', '3005')),
  database: {
    url: isProduction
      ? getRequiredEnv('DATABASE_URL')
      : getEnv('DATABASE_URL', 'postgresql://postgres:123456@host.docker.internal:5432/assistant_db')
  },
  jwt: {
    secret: isProduction ? getRequiredEnv('JWT_SECRET') : getEnv('JWT_SECRET', 'dev-jwt-secret'),
    expiresIn: getEnv('JWT_EXPIRES_IN', '24h')
  },
  apiKeySecret: isProduction ? getRequiredEnv('API_KEY_SECRET') : getEnv('API_KEY_SECRET', 'dev-api-key-secret'),
  cors: {
    origin: corsOrigin,
    credentials: true
  },
  markitdown: {
    apiUrl: getEnv('MARKITDOWN_API_URL', isProduction ? 'http://markitdown:8000' : 'http://localhost:8090'),
    apiKey: getEnv('MARKITDOWN_API_KEY', ''),
    timeout: parseInt(getEnv('MARKITDOWN_TIMEOUT', '60000'))
  }
}
