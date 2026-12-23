/**
 * @file types.ts
 * @description 聊天功能相关的TypeScript类型定义
 * 
 * @purpose 定义聊天功能中使用的所有数据结构和类型
 * 
 * @types
 * - Message: 消息数据结构，包含消息内容、类型、状态等信息
 * - Conversation: 对话数据结构，包含对话元数据和消息列表
 * - Attachment: 附件数据结构，包含文件信息和内容
 * - MessageMetadata: 消息元数据，包含额外的消息属性
 * - Assistant: AI助手数据结构，包含助手配置和状态
 * - User: 用户数据结构，包含用户信息和权限
 * - ChatState: 聊天状态结构，包含当前聊天会话的所有状态
 * 
 * @usage
 * ```typescript
 * import { Message, Conversation } from '../types';
 * 
 * const message: Message = {
 *   id: '1',
 *   type: 'user',
 *   content: '你好',
 *   timestamp: new Date(),
 *   status: 'sent'
 * };
 * ```
 * 
 * @notes
 * - 所有类型都经过严格定义，确保类型安全
 * - 使用联合类型和可选属性提高灵活性
 * - 类型定义遵循RESTful API的数据结构
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

// 消息类型定义
export interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  status: 'sending' | 'sent' | 'error';
  attachments?: Attachment[];
  metadata?: MessageMetadata;
  // 新增字段用于消息处理
  uniqueKey?: string;        // 用于React渲染的唯一标识
  sourceType?: 'api' | 'cache' | 'local';  // 消息来源类型
  contentHash?: string;      // 内容哈希，用于去重
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  thumbnail?: string;
  // Dify平台特定字段
  difyFileId?: string;
  extension?: string;
}

export interface MessageMetadata {
  thinking?: ThinkingStep[];
  tokens?: number;
  latency?: number;
  model?: string;
  fileContext?: {
    fileName: string;
    fileSize: string;
  };
}

export interface ThinkingStep {
  id: string;
  title: string;
  content: string;
  duration: number;
  confidence?: number;
}

// 对话类型定义
export interface Conversation {
  id: string;
  title: string;
  lastMessage?: Message;
  messageCount: number;
  createdAt: Date;
  updatedAt: Date;
  isPinned?: boolean;
  isArchived?: boolean;
}

// 平台配置类型定义
export interface PlatformConfig {
  id: string;
  name: 'ragflow' | 'maxkb' | 'sqlbot' | 'dify';
  apiUrl: string;
  apiKey: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

// 发送选项
export interface SendOptions {
  conversationId?: string;
  userId?: string;
  platform?: string;
  temperature?: number;
  maxTokens?: number;
}

// 文件上传选项
export interface FileUploadOptions {
  maxSize?: number;
  allowedTypes?: string[];
  compress?: boolean;
  maxWidth?: number;
  quality?: number;
}

// 响应式断点
export interface Breakpoints {
  mobile: string;
  tablet: string;
  desktop: string;
}

// 主题配置
export interface Theme {
  colors: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    error: string;
    success: string;
    warning: string;
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  borderRadius: {
    sm: string;
    md: string;
    lg: string;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
  };
}

// 错误类型
export enum ErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',
  API_ERROR = 'API_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

export interface AppError {
  type: ErrorType;
  message: string;
  details?: any;
  timestamp: Date;
}

// 发送状态
export enum SendStatus {
  IDLE = 'IDLE',
  SENDING = 'SENDING',
  SENT = 'SENT',
  ERROR = 'ERROR'
}

// 文件类型
export enum FileType {
  IMAGE = 'IMAGE',
  DOCUMENT = 'DOCUMENT',
  AUDIO = 'AUDIO',
  VIDEO = 'VIDEO',
  OTHER = 'OTHER'
}

// 消息状态
export enum MessageStatus {
  SENDING = 'sending',
  SENT = 'sent',
  ERROR = 'error'
}

// 平台枚举
export enum Platform {
  RAGFLOW = 'ragflow',
  MAXKB = 'maxkb',
  SQLBOT = 'sqlbot',
  DIFY = 'dify'
}
