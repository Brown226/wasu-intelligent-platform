/**
 * @file validators.ts
 * @description 通用验证函数集合，提供各种数据格式的验证功能
 * 
 * @purpose 提供可重用的验证函数，确保输入数据的有效性和安全性
 * 
 * @features
 * - 用户名验证：检查用户名格式和长度
 * - 密码验证：检查密码强度和格式要求
 * - URL验证：验证URL格式的有效性
 * - 正则表达式：使用正则表达式进行精确验证
 * - 类型安全：提供明确的返回类型
 * - 可扩展性：易于添加新的验证规则
 * 
 * @functions
 * - validateDragonName: 验证用户名格式（3-50字符，支持英文、数字、下划线）
 * - validatePassword: 基础密码验证（至少6位）
 * - validatePasswordStrong: 强密码验证（至少8位，包含大小写字母和数字）
 * - validateURL: 验证URL格式的有效性
 * 
 * @usage
 * ```typescript
 * import { 
 *   validateDragonName, 
 *   validatePassword, 
 *   validatePasswordStrong, 
 *   validateURL 
 * } from '../utils/validators'
 * 
 * // 验证用户名
 * const isValidUsername = validateDragonName('user_123'); // true
 * 
 * // 验证基础密码
 * const isValidPassword = validatePassword('123456'); // true
 * 
 * // 验证强密码
 * const isStrongPassword = validatePasswordStrong('Pass1234'); // true
 * 
 * // 验证URL
 * const isValidUrl = validateURL('https://example.com'); // true
 * ```
 * 
 * @notes
 * - 所有验证函数返回布尔值，表示验证是否通过
 * - 用户名验证使用严格的正则表达式，确保安全性
 * - 密码验证分为基础和强密码两个级别，适应不同安全需求
 * - URL验证使用原生URL构造函数，支持各种URL格式
 * - 可以根据业务需求调整验证规则
 * - 建议在表单验证和API请求前使用这些验证函数
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

export const validateDragonName = (name: string): boolean => {
  // 3-50字符，支持英文、数字、下划线
  const regex = /^[a-zA-Z0-9_]{3,50}$/
  return regex.test(name)
}

// 为兼容现有代码添加别名
export const validateUsername = validateDragonName

export const validatePassword = (password: string): boolean => {
  // 至少6位
  return password.length >= 6
}

export const validatePasswordStrong = (password: string): boolean => {
  // 至少8位，包含大小写字母和数字
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/
  return regex.test(password)
}

export const validateURL = (url: string): boolean => {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

