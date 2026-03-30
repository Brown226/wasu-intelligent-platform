import bcrypt from 'bcryptjs'
import { query } from './db.js'

const SALT_ROUNDS = 10

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export const comparePassword = async (
  password: string,
  hash: string
): Promise<boolean> => {
  return bcrypt.compare(password, hash)
}

export const resetPassword = async (userId: string): Promise<void> => {
  const defaultPassword = 'password'
  const passwordHash = await hashPassword(defaultPassword)
  await query(
    'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
    [passwordHash, userId]
  )
}

