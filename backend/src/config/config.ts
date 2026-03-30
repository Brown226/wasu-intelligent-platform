export const config = {
  port: 3005,
  database: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:123456@localhost:5432/assistant_db'
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  },
  apiKeySecret: process.env.API_KEY_SECRET || 'your-api-key-secret-change-in-production',
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true
  }
}