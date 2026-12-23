/**
 * @file messageProcessor.ts
 * @description 消息处理工具模块，提供消息格式标准化、去重和排序功能
 * 
 * @purpose 解决聊天界面中的消息渲染问题，包括React key重复警告和消息排序问题
 * 
 * @features
 * - 消息格式标准化：统一不同来源的消息格式
 * - 消息去重：基于内容和时间戳的智能去重算法
 * - 消息排序：按时间戳排序，处理相同时间戳的特殊情况
 * - 唯一Key生成：为React渲染生成稳定的唯一标识符
 * - 内容哈希：生成消息内容的哈希值用于去重
 * - 错误处理：优雅处理异常数据和边界情况
 * 
 * @author 系统开发团队
 * @version 1.0.0
 * @date 2023-12-15
 */

import { Message, Attachment, MessageMetadata } from '../components/Chat/types';

/**
 * 消息处理器配置接口
 */
export interface MessageProcessorConfig {
  /** 是否使用内容哈希生成key */
  useContentHash: boolean;
  /** 是否在key中包含时间戳 */
  includeTimestamp: boolean;
  /** 当无法生成唯一key时是否回退到索引 */
  fallbackToIndex: boolean;
  /** 去重时是否保留最新版本 */
  keepLatestVersion: boolean;
}

/**
 * 扩展的消息接口，包含处理所需的额外字段
 */
export interface ProcessedMessage extends Message {
  /** 用于React渲染的唯一标识 */
  uniqueKey?: string;
  /** 消息来源类型 */
  sourceType?: 'api' | 'cache' | 'local';
  /** 内容哈希，用于去重 */
  contentHash?: string;
  /** 原始数据，用于调试 */
  rawData?: any;
}

/**
 * 消息处理状态
 */
export interface MessageProcessingState {
  /** 是否正在处理 */
  isProcessing: boolean;
  /** 最后处理的时间戳 */
  lastProcessedTimestamp: number;
  /** 重复消息数量 */
  duplicateCount: number;
  /** 错误数量 */
  errorCount: number;
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: MessageProcessorConfig = {
  useContentHash: true,
  includeTimestamp: true,
  fallbackToIndex: true,
  keepLatestVersion: true,
};

/**
 * 消息处理器类
 */
export class MessageProcessor {
  private config: MessageProcessorConfig;
  private state: MessageProcessingState;

  constructor(config: Partial<MessageProcessorConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.state = {
      isProcessing: false,
      lastProcessedTimestamp: 0,
      duplicateCount: 0,
      errorCount: 0,
    };
  }

  /**
   * 格式化消息列表，统一不同来源的消息格式
   * 
   * @param rawMessages 原始消息数据数组
   * @param sourceType 消息来源类型
   * @returns 格式化后的消息数组
   */
  public formatMessages(rawMessages: any[], sourceType: 'api' | 'cache' | 'local' = 'api'): ProcessedMessage[] {
    if (!Array.isArray(rawMessages)) {
      console.warn('formatMessages: 输入不是数组，返回空数组');
      return [];
    }

    this.state.isProcessing = true;
    this.state.errorCount = 0;

    try {
      const formattedMessages = rawMessages.map((rawMsg, index) => {
        try {
          return this.formatSingleMessage(rawMsg, sourceType);
        } catch (error) {
          this.state.errorCount++;
          console.error(`格式化消息失败 (索引: ${index}):`, error, rawMsg);
          return this.createFallbackMessage(rawMsg, sourceType, index);
        }
      }).filter(Boolean) as ProcessedMessage[];

      this.state.lastProcessedTimestamp = Date.now();
      return formattedMessages;
    } finally {
      this.state.isProcessing = false;
    }
  }

  /**
   * 格式化单条消息
   */
  private formatSingleMessage(rawMsg: any, sourceType: 'api' | 'cache' | 'local'): ProcessedMessage {
    // 如果已经是标准格式的消息，直接处理
    if (this.isStandardMessage(rawMsg)) {
      return this.enhanceMessage(rawMsg, sourceType);
    }

    // 统一不同API格式的消息
    const standardMessage = this.normalizeMessageFormat(rawMsg);
    return this.enhanceMessage(standardMessage, sourceType);
  }

  /**
   * 检查是否为标准消息格式
   */
  private isStandardMessage(msg: any): msg is Message {
    return (
      msg &&
      typeof msg === 'object' &&
      typeof msg.id === 'string' &&
      (msg.type === 'user' || msg.type === 'assistant') &&
      typeof msg.content === 'string' &&
      msg.timestamp instanceof Date
    );
  }

  /**
   * 标准化消息格式，处理不同API的响应格式
   */
  private normalizeMessageFormat(rawMsg: any): Message {
    const now = new Date();
    
    // 基础消息结构
    const message: Message = {
      id: this.extractMessageId(rawMsg),
      type: this.extractMessageType(rawMsg),
      content: this.extractMessageContent(rawMsg),
      timestamp: this.extractTimestamp(rawMsg) || now,
      status: this.extractMessageStatus(rawMsg),
      attachments: this.extractAttachments(rawMsg),
      metadata: this.extractMetadata(rawMsg),
    };

    return message;
  }

  /**
   * 提取消息ID
   */
  private extractMessageId(rawMsg: any): string {
    // 尝试多种可能的ID字段
    const idFields = ['id', 'message_id', 'messageId', 'chat_record_id', 'recordId'];
    
    for (const field of idFields) {
      if (rawMsg[field] && typeof rawMsg[field] === 'string') {
        return rawMsg[field];
      }
    }

    // 如果没有ID，生成一个
    return `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  /**
   * 提取消息类型
   */
  private extractMessageType(rawMsg: any): 'user' | 'assistant' {
    const type = rawMsg.type || rawMsg.role || rawMsg.sender;
    
    if (type === 'user' || type === 'human') return 'user';
    if (type === 'assistant' || type === 'ai' || type === 'bot') return 'assistant';
    
    // 根据其他字段推断
    if (rawMsg.is_user || rawMsg.isUser) return 'user';
    if (rawMsg.is_assistant || rawMsg.isAssistant) return 'assistant';
    
    // 默认为assistant
    return 'assistant';
  }

  /**
   * 提取消息内容
   */
  private extractMessageContent(rawMsg: any): string {
    // 尝试多种可能的内容字段
    const contentFields = ['content', 'message', 'text', 'answer', 'response'];
    
    for (const field of contentFields) {
      if (rawMsg[field] && typeof rawMsg[field] === 'string') {
        return rawMsg[field].trim();
      }
    }

    // 如果是对象，尝试序列化
    if (typeof rawMsg === 'object' && rawMsg !== null) {
      return JSON.stringify(rawMsg);
    }

    return String(rawMsg || '');
  }

  /**
   * 提取时间戳
   */
  private extractTimestamp(rawMsg: any): Date | null {
    const timestampFields = ['timestamp', 'created_at', 'createdAt', 'time', 'date'];
    
    for (const field of timestampFields) {
      const value = rawMsg[field];
      if (value) {
        // 尝试解析时间戳
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
    }

    return null;
  }

  /**
   * 提取消息状态
   */
  private extractMessageStatus(rawMsg: any): 'sending' | 'sent' | 'error' {
    const status = rawMsg.status || rawMsg.state;
    
    if (status === 'sending' || status === 'pending') return 'sending';
    if (status === 'error' || status === 'failed') return 'error';
    
    return 'sent';
  }

  /**
   * 提取附件信息
   */
  private extractAttachments(rawMsg: any): Attachment[] | undefined {
    const attachments = rawMsg.attachments || rawMsg.files;
    
    if (!Array.isArray(attachments)) return undefined;
    
    return attachments.map((att: any) => ({
      id: att.id || `att-${Math.random().toString(36).slice(2)}`,
      name: att.name || att.filename || 'unknown',
      type: att.type || att.mimeType || 'application/octet-stream',
      size: att.size || 0,
      url: att.url || att.path || '',
      thumbnail: att.thumbnail,
      difyFileId: att.difyFileId || att.file_id,
      extension: att.extension || att.ext,
    }));
  }

  /**
   * 提取元数据
   */
  private extractMetadata(rawMsg: any): MessageMetadata | undefined {
    const metadata: MessageMetadata = {};
    
    // 提取思考过程
    if (rawMsg.thinking || rawMsg.thoughts) {
      const thinking = rawMsg.thinking || rawMsg.thoughts;
      if (Array.isArray(thinking)) {
        metadata.thinking = thinking.map((step: any) => ({
          id: step.id || `step-${Math.random().toString(36).slice(2)}`,
          title: step.title || '',
          content: step.content || step.text || '',
          duration: step.duration || 0,
          confidence: step.confidence,
        }));
      }
    }

    // 提取其他元数据
    if (rawMsg.tokens) metadata.tokens = rawMsg.tokens;
    if (rawMsg.latency) metadata.latency = rawMsg.latency;
    if (rawMsg.model) metadata.model = rawMsg.model;
    
    if (rawMsg.fileContext) {
      metadata.fileContext = {
        fileName: rawMsg.fileContext.fileName || '',
        fileSize: rawMsg.fileContext.fileSize || '',
      };
    }

    return Object.keys(metadata).length > 0 ? metadata : undefined;
  }

  /**
   * 增强消息，添加处理所需的额外字段
   */
  private enhanceMessage(message: Message, sourceType: 'api' | 'cache' | 'local'): ProcessedMessage {
    const processedMessage: ProcessedMessage = {
      ...message,
      sourceType,
      contentHash: this.generateContentHash(message),
    };

    return processedMessage;
  }

  /**
   * 创建回退消息，用于处理格式化失败的情况
   */
  private createFallbackMessage(rawMsg: any, sourceType: 'api' | 'cache' | 'local', index: number): ProcessedMessage {
    const fallbackMessage: ProcessedMessage = {
      id: `fallback-${Date.now()}-${index}`,
      type: 'assistant',
      content: '消息格式错误，无法显示',
      timestamp: new Date(),
      status: 'error',
      sourceType,
      contentHash: this.generateContentHash({ content: 'error', timestamp: new Date() } as Message),
      rawData: rawMsg,
    };

    return fallbackMessage;
  }

  /**
   * 生成消息内容哈希
   */
  private generateContentHash(message: Message): string {
    const hashContent = `${message.type}-${message.content}-${message.timestamp.getTime()}`;
    
    // 在浏览器环境中使用简单的哈希算法
    let hash = 0;
    for (let i = 0; i < hashContent.length; i++) {
      const char = hashContent.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 转换为32位整数
    }
    
    return Math.abs(hash).toString(36);
  }

  /**
   * 消息去重，基于内容哈希和时间戳
   * 
   * @param messages 消息数组
   * @returns 去重后的消息数组
   */
  public deduplicateMessages(messages: ProcessedMessage[]): ProcessedMessage[] {
    if (!Array.isArray(messages) || messages.length === 0) {
      return [];
    }

    const seen = new Map<string, ProcessedMessage>();
    this.state.duplicateCount = 0;

    for (const message of messages) {
      const dedupeKey = this.generateDedupeKey(message);
      
      if (seen.has(dedupeKey)) {
        this.state.duplicateCount++;
        const existingMessage = seen.get(dedupeKey)!;
        
        // 如果配置为保留最新版本，比较时间戳
        if (this.config.keepLatestVersion) {
          if (message.timestamp.getTime() > existingMessage.timestamp.getTime()) {
            seen.set(dedupeKey, message);
          }
        }
      } else {
        seen.set(dedupeKey, message);
      }
    }

    return Array.from(seen.values());
  }

  /**
   * 生成去重键
   */
  private generateDedupeKey(message: ProcessedMessage): string {
    // 基于消息类型、内容片段和时间戳生成去重键
    const contentSnippet = message.content.slice(0, 100); // 取前100个字符
    const timeWindow = Math.floor(message.timestamp.getTime() / 1000); // 精确到秒
    
    return `${message.type}-${contentSnippet}-${timeWindow}`;
  }

  /**
   * 按时间排序消息
   * 
   * @param messages 消息数组
   * @returns 排序后的消息数组
   */
  public sortMessagesByTime(messages: ProcessedMessage[]): ProcessedMessage[] {
    if (!Array.isArray(messages)) {
      return [];
    }

    return [...messages].sort((a, b) => {
      const timeA = a.timestamp.getTime();
      const timeB = b.timestamp.getTime();
      
      // 首先按时间戳排序
      if (timeA !== timeB) {
        return timeA - timeB;
      }
      
      // 相同时间戳时，用户消息排在助手消息之前
      if (a.type !== b.type) {
        return a.type === 'user' ? -1 : 1;
      }
      
      // 相同类型和时间戳，按ID排序保证稳定性
      return a.id.localeCompare(b.id);
    });
  }

  /**
   * 为消息生成唯一的React key
   * 
   * @param message 消息对象
   * @param index 消息在列表中的索引
   * @returns 唯一的React key
   */
  public generateUniqueKey(message: ProcessedMessage, index: number): string {
    const keyParts: string[] = [];

    // 基础ID
    keyParts.push(message.id);

    // 如果配置使用内容哈希
    if (this.config.useContentHash && message.contentHash) {
      keyParts.push(message.contentHash);
    }

    // 如果配置包含时间戳
    if (this.config.includeTimestamp) {
      keyParts.push(message.timestamp.getTime().toString());
    }

    // 如果配置允许回退到索引
    if (this.config.fallbackToIndex) {
      keyParts.push(index.toString());
    }

    const uniqueKey = keyParts.join('-');
    
    // 确保key的唯一性，如果检测到重复则添加随机后缀
    return this.ensureKeyUniqueness(uniqueKey);
  }

  /**
   * 确保key的唯一性
   */
  private keyRegistry = new Set<string>();
  
  private ensureKeyUniqueness(key: string): string {
    if (!this.keyRegistry.has(key)) {
      this.keyRegistry.add(key);
      return key;
    }

    // 如果key重复，添加随机后缀
    let counter = 1;
    let uniqueKey = `${key}-${counter}`;
    
    while (this.keyRegistry.has(uniqueKey)) {
      counter++;
      uniqueKey = `${key}-${counter}`;
    }
    
    this.keyRegistry.add(uniqueKey);
    return uniqueKey;
  }

  /**
   * 清理key注册表（在对话切换时调用）
   */
  public clearKeyRegistry(): void {
    this.keyRegistry.clear();
  }

  /**
   * 完整的消息处理流程
   * 
   * @param rawMessages 原始消息数据
   * @param sourceType 消息来源类型
   * @returns 处理后的消息数组，包含唯一key
   */
  public processMessages(
    rawMessages: any[], 
    sourceType: 'api' | 'cache' | 'local' = 'api'
  ): ProcessedMessage[] {
    // 1. 格式化消息
    const formattedMessages = this.formatMessages(rawMessages, sourceType);
    
    // 2. 去重
    const deduplicatedMessages = this.deduplicateMessages(formattedMessages);
    
    // 3. 排序
    const sortedMessages = this.sortMessagesByTime(deduplicatedMessages);
    
    // 4. 生成唯一key
    const messagesWithKeys = sortedMessages.map((message, index) => ({
      ...message,
      uniqueKey: this.generateUniqueKey(message, index),
    }));

    return messagesWithKeys;
  }

  /**
   * 获取处理状态
   */
  public getProcessingState(): MessageProcessingState {
    return { ...this.state };
  }

  /**
   * 重置处理状态
   */
  public resetState(): void {
    this.state = {
      isProcessing: false,
      lastProcessedTimestamp: 0,
      duplicateCount: 0,
      errorCount: 0,
    };
    this.clearKeyRegistry();
  }
}

/**
 * 默认消息处理器实例
 */
export const defaultMessageProcessor = new MessageProcessor();

/**
 * 便捷函数：格式化消息
 */
export function formatMessages(rawMessages: any[], sourceType: 'api' | 'cache' | 'local' = 'api'): ProcessedMessage[] {
  return defaultMessageProcessor.formatMessages(rawMessages, sourceType);
}

/**
 * 便捷函数：消息去重
 */
export function deduplicateMessages(messages: ProcessedMessage[]): ProcessedMessage[] {
  return defaultMessageProcessor.deduplicateMessages(messages);
}

/**
 * 便捷函数：消息排序
 */
export function sortMessagesByTime(messages: ProcessedMessage[]): ProcessedMessage[] {
  return defaultMessageProcessor.sortMessagesByTime(messages);
}

/**
 * 便捷函数：生成唯一key
 */
export function generateUniqueKey(message: ProcessedMessage, index: number): string {
  return defaultMessageProcessor.generateUniqueKey(message, index);
}

/**
 * 便捷函数：完整处理流程
 */
export function processMessages(rawMessages: any[], sourceType: 'api' | 'cache' | 'local' = 'api'): ProcessedMessage[] {
  return defaultMessageProcessor.processMessages(rawMessages, sourceType);
}