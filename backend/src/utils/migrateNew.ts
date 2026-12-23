import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import pool from '../utils/db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const migrationsDir = path.join(__dirname, '../../../migrations')
const targetFiles = ['006_secondary_assistants_api.sql', '007_conversation_logs_extend.sql', '008_secondary_assistants_conversation_id.sql', '009_secondary_assistants_mode.sql']

async function runNewMigrations() {
  try {
    console.log('开始执行增量数据库迁移...')

    for (const file of targetFiles) {
      const filePath = path.join(migrationsDir, file)
      if (!fs.existsSync(filePath)) {
        console.log(`跳过缺失的迁移文件: ${file}`)
        continue
      }
      console.log(`执行迁移: ${file}`)
      const sql = fs.readFileSync(filePath, 'utf-8')
      try {
        await pool.query(sql)
        console.log(`✓ ${file} 完成`)
      } catch (err) {
        console.warn(`跳过迁移错误(${file}):`, err)
      }
    }

    console.log('增量迁移执行完成')
    process.exit(0)
  } catch (error) {
    console.error('增量迁移失败:', error)
    process.exit(1)
  }
}

runNewMigrations()
