export const config = {
  port: parseInt(process.env.PORT || '3005'),
  database: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:123456@host.docker.internal:5432/assistant_db'
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  },
  apiKeySecret: process.env.API_KEY_SECRET || 'your-api-key-secret-change-in-production',
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
  },
  markitdown: {
    apiUrl: process.env.MARKITDOWN_API_URL || (
      process.env.NODE_ENV === 'production'
        ? 'http://markitdown:8000'
        : 'http://localhost:8090'
    ),
    apiKey: process.env.MARKITDOWN_API_KEY || '',
    timeout: parseInt(process.env.MARKITDOWN_TIMEOUT || '60000')
  }
}