import dotenv from 'dotenv'

dotenv.config()

export const config = {
  jwt: {
    secret: process.env.JWT_SECRET || 'default_secret_change_this',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  qaLogDir: process.env.QA_LOG_DIR || './logs/qa_logs',
  port: parseInt(process.env.PORT || '3000'),
  nodeEnv: process.env.NODE_ENV || 'development',
  apiKeySecret: process.env.API_KEY_SECRET || 'replace_with_strong_secret',
}


