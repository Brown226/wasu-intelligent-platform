import { Pool } from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:123456@host.docker.internal:5432/assistant_db',
  ssl: false,
  max: 30,
  min: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
})

// 测试数据库连接
pool.connect()
  .then(client => {
    console.log('数据库连接成功')
    client.release()
  })
  .catch(error => {
    console.error('数据库连接失败:', error.message)
  })

export const query = async (text: string, params?: any[]) => {
  const start = Date.now()
  try {
    const result = await pool.query(text, params)
    const duration = Date.now() - start
    console.log('Executed query', { text, duration, rows: result.rowCount })
    return result
  } catch (error) {
    console.error('Database query error', { text, params, error })
    throw error
  }
}

export const getClient = () => {
  return pool.connect()
}

export default pool