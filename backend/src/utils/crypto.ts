import crypto from 'crypto'

const algorithm = 'aes-256-gcm'

export const encrypt = (plaintext: string, secret: string): string => {
  const iv = crypto.randomBytes(12)
  const key = crypto.createHash('sha256').update(secret).digest()
  const cipher = crypto.createCipheriv(algorithm, key, iv)
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, enc]).toString('base64')
}

export const decrypt = (ciphertext: string, secret: string): string => {
  const buf = Buffer.from(ciphertext, 'base64')
  const iv = buf.slice(0, 12)
  const tag = buf.slice(12, 28)
  const data = buf.slice(28)
  const key = crypto.createHash('sha256').update(secret).digest()
  const decipher = crypto.createDecipheriv(algorithm, key, iv)
  decipher.setAuthTag(tag)
  const dec = Buffer.concat([decipher.update(data), decipher.final()])
  return dec.toString('utf8')
}

