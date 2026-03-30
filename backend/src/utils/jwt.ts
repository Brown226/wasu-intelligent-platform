import jwt, { SignOptions } from 'jsonwebtoken'
import { config } from '../config/config.js'

export interface TokenPayload {
  userId: string
  username: string
  role?: string
}

const jwtSecret = config.jwt.secret as jwt.Secret
const jwtExpires = config.jwt.expiresIn as string

export const generateToken = (payload: TokenPayload): string => {
  const options: SignOptions = { expiresIn: jwtExpires as any }
  return jwt.sign(payload, jwtSecret, options)
}

export const verifyToken = (token: string): TokenPayload => {
  try {
    return jwt.verify(token, jwtSecret) as TokenPayload
  } catch (error) {
    throw new Error('Token无效或已过期')
  }
}


